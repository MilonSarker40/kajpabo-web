import "dotenv/config";
import http from "node:http";
import type { Server as SocketIOServer } from "socket.io";
import app from "./app";
import { env } from "./config/env";
import { connectDatabase, disconnectDatabase } from "./config/database";
import { initializeChatSocket } from "./sockets/chat.socket";

// ==========================================
// SERVER CONFIGURATION
// ==========================================
const SHUTDOWN_TIMEOUT = 15_000;

// ==========================================
// HTTP SERVER
// ==========================================
const server = http.createServer(app);

// ==========================================
// SOCKET.IO INSTANCE
// ==========================================

let io: SocketIOServer | null = null;

// ==========================================
// SERVER LIFECYCLE STATE
// ==========================================

let isShuttingDown = false;
let hasStarted = false;
let startupPromise: Promise<void> | null = null;

// ==========================================
// SERVER STARTUP INFORMATION
// ==========================================

function logServerInformation(): void {
  console.log("");
  console.log("========================================");
  console.log("       KajPabo Backend Started       ");
  console.log("========================================");
  console.log(`Environment : ${env.NODE_ENV}`);
  console.log(`Host        : ${env.HOST}`);
  console.log(`Port        : ${env.PORT}`);
  console.log("----------------------------------------");
  console.log(`API         : http://localhost:${env.PORT}/api/v1`);
  console.log(`Health      : http://localhost:${env.PORT}/api/health`);
  console.log(`Swagger     : http://localhost:${env.PORT}/api-docs`);
  console.log(`Socket.IO   : http://localhost:${env.PORT}`);
  console.log("----------------------------------------");
  console.log("PostgreSQL  : Connected");
  console.log("Socket.IO   : Initialized");
  console.log("HTTP Server : Running");
  console.log("========================================");
  console.log("");
}

// ==========================================
// START HTTP SERVER
// ==========================================

function listenServer(): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    // ======================================
    // STARTUP ERROR HANDLER
    // ======================================
    function handleError(error: Error): void {
      server.off("listening", handleListening);
      reject(error);
    }

    // ======================================
    // LISTENING HANDLER
    // ======================================

    function handleListening(): void {
      server.off("error", handleError);
      resolve();
    }

    // ======================================
    // REGISTER TEMPORARY LISTENERS
    // ======================================

    server.once("error", handleError);
    server.once("listening", handleListening);

    // ======================================
    // START LISTENING
    // ======================================

    try {
      server.listen(env.PORT, env.HOST);
    } catch (error) {
      server.off("error", handleError);

      server.off("listening", handleListening);

      reject(error);
    }
  });
}

// ==========================================
// START APPLICATION
// ==========================================

async function startServer(): Promise<void> {
  // ========================================
  // CONNECT DATABASE
  // ========================================
  console.log("Connecting to PostgreSQL...");
  await connectDatabase();
  console.log("Database connected successfully");

  // Prevent server startup when a shutdown
  // signal arrives during database connection.

  if (isShuttingDown) {
    return;
  }

  // ========================================
  // INITIALIZE SOCKET.IO
  // ========================================
  io = initializeChatSocket(server);
  console.log("Socket.IO initialized successfully");

  // ========================================
  // START HTTP SERVER
  // ========================================
  await listenServer();
  hasStarted = true;
  if (!isShuttingDown) {
    logServerInformation();
  }
}

// ==========================================
// CLOSE SOCKET.IO SERVER
// ==========================================
async function closeSocketServer(): Promise<void> {
  const socketServer = io;

  if (!socketServer) {
    return;
  }

  console.log("Closing Socket.IO connections...");

  await new Promise<void>((resolve, reject) => {
    const closeResult = socketServer.close((error?: Error) => {
      if (error) {
        const serverError = error as NodeJS.ErrnoException;

        // The HTTP server may not have started
        // successfully before shutdown.

        if (serverError.code !== "ERR_SERVER_NOT_RUNNING") {
          reject(error);

          return;
        }
      }

      resolve();
    });

    // Handle asynchronous close errors.

    void Promise.resolve(closeResult).catch(reject);
  });
  io = null;
  console.log("Socket.IO connections closed successfully");
}

// ==========================================
// CLOSE HTTP SERVER
// ==========================================

async function closeHttpServer(): Promise<void> {
  // Socket.IO close() also closes the
  // underlying HTTP server.
  if (!server.listening) {
    return;
  }

  console.log("Closing HTTP server...");

  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        const serverError = error as NodeJS.ErrnoException;
        if (serverError.code !== "ERR_SERVER_NOT_RUNNING") {
          reject(error);

          return;
        }
      }
      resolve();
    });
  });

  console.log("HTTP server closed successfully");
}

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================

async function shutdown(signal: string, exitCode = 0): Promise<void> {
  // Preserve fatal exit status even if
  // shutdown is already in progress.
  if (exitCode !== 0) {
    process.exitCode = exitCode;
  }

  // ========================================
  // PREVENT DUPLICATE SHUTDOWN
  // ========================================
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  console.log("");
  console.log("========================================");
  console.log(`Shutdown requested: ${signal}`);
  console.log("Closing KajPabo AI Backend...");
  console.log("========================================");

  // ========================================
  // FORCE SHUTDOWN TIMEOUT
  // ========================================
  const shutdownTimer = setTimeout(() => {
    console.error("Graceful shutdown timed out. Force exiting...");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT);

  try {
    // ======================================
    // WAIT FOR STARTUP TO SETTLE
    // ======================================
    if (startupPromise) {
      await startupPromise.catch(() => undefined);
    }

    // ======================================
    // CLOSE SOCKET.IO
    // ======================================

    try {
      await closeSocketServer();
    } catch (error) {
      console.error("Socket.IO shutdown failed:", error);
      process.exitCode = 1;
    }

    // ======================================
    // CLOSE HTTP SERVER
    // ======================================

    try {
      await closeHttpServer();
    } catch (error) {
      console.error("HTTP server shutdown failed:", error);
      process.exitCode = 1;
    }

    // ======================================
    // DISCONNECT DATABASE
    // ======================================

    try {
      console.log("Disconnecting PostgreSQL...");
      await disconnectDatabase();
      console.log("Database disconnected successfully");
    } catch (error) {
      console.error("Database disconnect failed:", error);
      process.exitCode = 1;
    }

    // ======================================
    // SHUTDOWN COMPLETED
    // ======================================
    hasStarted = false;
    console.log("----------------------------------------");
    if (process.exitCode === 1) {
      console.log("KajPabo AI Backend stopped with errors");
    } else {
      console.log("KajPabo AI Backend stopped successfully");
    }
    console.log("========================================");
    console.log("");
  } finally {
    clearTimeout(shutdownTimer);
  }
}

// ==========================================
// HTTP SERVER ERROR HANDLER
// ==========================================

server.on("error", (error) => {
  // Startup errors are handled by listenServer().
  if (!hasStarted) {
    return;
  }
  console.error("HTTP Server Error:", error);
  void shutdown("SERVER_ERROR", 1);
});

// ==========================================
// SIGINT HANDLER
// ==========================================

// Usually triggered by Ctrl + C.
process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

// ==========================================
// SIGTERM HANDLER
// ==========================================

// Used by hosting platforms, Docker,
// process managers and operating systems.
process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

// ==========================================
// UNHANDLED PROMISE REJECTION
// ==========================================

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Promise Rejection:", reason);
  void shutdown("UNHANDLED_REJECTION", 1);
});

// ==========================================
// UNCAUGHT EXCEPTION
// ==========================================

process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  void shutdown("UNCAUGHT_EXCEPTION", 1);
});

// ==========================================
// BOOTSTRAP APPLICATION
// ==========================================
startupPromise = startServer();

// ==========================================
// HANDLE STARTUP FAILURE
// ==========================================
void startupPromise.catch((error: unknown) => {
  const serverError = error as NodeJS.ErrnoException;

  // ========================================
  // PORT ALREADY IN USE
  // ========================================
  if (serverError?.code === "EADDRINUSE") {
    console.error(`Port ${env.PORT} is already in use.`);
  }

  // ========================================
  // PERMISSION ERROR
  // ========================================
  else if (serverError?.code === "EACCES") {
    console.error(`Permission denied for port ${env.PORT}.`);
  }

  // ========================================
  // OTHER STARTUP ERRORS
  // ========================================
  else {
    console.error("Server startup failed:", error);
  }
  void shutdown("STARTUP_ERROR", 1);
});

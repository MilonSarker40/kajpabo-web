import { Server } from "socket.io";
import type { Server as HttpServer } from "node:http";
export declare function initializeChatSocket(server: HttpServer): Server<import("socket.io").DefaultEventsMap, import("socket.io").DefaultEventsMap, import("socket.io").DefaultEventsMap, any>;

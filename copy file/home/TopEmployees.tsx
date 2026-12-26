import Link from "next/link";
import { MapPin, Star } from "lucide-react";

interface Employee {
  id: string;
  slug: string;
  name: string;
  title: string;
  location: string;
  rating: number;
  skills: string[];
  avatarUrl?: string | null;
}

interface TopEmployeesProps {
  employees: Employee[];
}

export default function TopEmployees({ employees }: TopEmployeesProps) {
  return (
    <section className="bg-surface-muted py-16">
      <div className="container-main">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="section-heading">Top Professionals</h2>
            <p className="section-description mt-3">
              Meet skilled professionals ready to work with you.
            </p>
          </div>


        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {employees.map((employee) => (
            <article
              key={employee.id}
              className="card card-hover p-5 text-center"
            >
              <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-indigo-light text-2xl font-bold text-indigo">
                {employee.avatarUrl ? (
                  <img
                    src={employee.avatarUrl}
                    alt={employee.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  employee.name.charAt(0).toUpperCase()
                )}
              </div>

              <h3 className="mt-4 font-bold text-primary">{employee.name}</h3>

              <p className="mt-1 text-sm text-muted">{employee.title}</p>

              <div className="mt-3 flex justify-center gap-1 text-xs text-muted">
                <MapPin size={14} />
                {employee.location}
              </div>

              <div className="mt-3 flex items-center justify-center gap-1 text-sm font-semibold text-warning">
                <Star size={15} fill="currentColor" />
                {employee.rating.toFixed(1)}
              </div>

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {employee.skills.slice(0, 3).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md bg-indigo-light px-2.5 py-1 text-xs text-indigo"
                  >
                    {skill}
                  </span>
                ))}
              </div>

              <p className="mt-5 text-xs font-medium text-muted">
                Professional profile preview
              </p>
            </article>
          ))}
        </div>

        {employees.length === 0 && (
          <p className="card p-8 text-center text-sm text-muted">
            No professionals available.
          </p>
        )}
      </div>
    </section>
  );
}

import React from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle,
  Clock,
  MapPin,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";
import Navbar from "../components/Navbar";

const LandingPage = () => {
  const navigate = useNavigate();

  const metrics = [
    { label: "AI triage", value: "Auto" },
    { label: "SLA tracking", value: "Live" },
    { label: "Roles", value: "3" },
  ];

  const features = [
    {
      icon: <Sparkles className="text-cyan-600" size={28} />,
      title: "Automatic priority classification",
      description:
        "Complaints are scored from issue details so citizens cannot game priority and staff can focus on urgent cases.",
    },
    {
      icon: <Clock className="text-amber-600" size={28} />,
      title: "SLA and escalation workflow",
      description:
        "Due dates, overdue flags, escalation, staff proof, and admin verification keep every ticket accountable.",
    },
    {
      icon: <BarChart3 className="text-emerald-600" size={28} />,
      title: "Admin analytics",
      description:
        "Admins get resolution rate, priority mix, overdue cases, and staff workload in one operational view.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-slate-950">
      <Navbar />

      <main className="pt-28">
        <section className="px-4 pb-16">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-[1.05fr_0.95fr] gap-10 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-cyan-50 px-4 py-2 text-sm font-semibold text-cyan-800">
                <Shield size={16} />
                Civic grievance management platform
              </div>
              <h1 className="mt-6 text-5xl md:text-6xl font-bold leading-tight tracking-tight text-slate-950">
                Grievio
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
                A full-stack system for citizens, staff, and admins to file,
                assign, resolve, verify, and analyze public complaints with
                transparent SLA tracking.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => navigate("/signup")}
                  className="rounded-lg bg-slate-950 px-6 py-3 font-semibold text-white hover:bg-slate-800"
                >
                  Create Account
                </button>
                <button
                  onClick={() => navigate("/login")}
                  className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-800 hover:border-slate-400"
                >
                  Sign In
                </button>
              </div>
              <div className="mt-8 grid grid-cols-3 gap-3 max-w-xl">
                {metrics.map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <p className="text-2xl font-bold text-slate-950">
                      {metric.value}
                    </p>
                    <p className="text-xs font-medium text-slate-500">
                      {metric.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-sm font-semibold text-slate-500">
                    Live Operations
                  </p>
                  <h2 className="text-xl font-bold text-slate-950">
                    Complaint Queue
                  </h2>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  92% resolved
                </span>
              </div>
              <div className="mt-5 space-y-3">
                {[
                  ["Sewage overflow near market", "high", "Water", "Due today"],
                  ["Broken street light", "medium", "Electricity", "2 days"],
                  ["Pothole on service lane", "medium", "Roads", "4 days"],
                ].map(([title, priority, dept, due]) => (
                  <div
                    key={title}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-slate-950">{title}</p>
                        <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                          <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-cyan-800">
                            {dept}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-1 ${
                              priority === "high"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {priority}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-slate-500">
                        {due}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="border-y border-slate-200 bg-white px-4 py-16">
          <div className="max-w-7xl mx-auto">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold text-slate-950">
                Built like a real operations tool
              </h2>
              <p className="mt-3 text-slate-600">
                Grievio now focuses on workflows companies expect in a serious
                full-stack internship project.
              </p>
            </div>
            <div className="mt-8 grid md:grid-cols-3 gap-5">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="rounded-xl border border-slate-200 bg-[#fbfcfd] p-6"
                >
                  {feature.icon}
                  <h3 className="mt-4 text-lg font-bold text-slate-950">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 py-16">
          <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-4">
            {[
              [Users, "Citizens", "Submit issues with photos and location."],
              [Shield, "Admins", "Assign work and verify resolutions."],
              [CheckCircle, "Staff", "Resolve cases with proof uploads."],
              [MapPin, "Cities", "Route tickets by department and city."],
            ].map(([Icon, title, text]) => (
              <div
                key={title}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <Icon className="text-slate-700" size={24} />
                <h3 className="mt-4 font-bold text-slate-950">{title}</h3>
                <p className="mt-2 text-sm text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="px-4 pb-16">
          <div className="max-w-7xl mx-auto rounded-2xl bg-slate-950 p-8 text-white md:flex md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-bold">Ready to test the workflow?</h2>
              <p className="mt-2 text-slate-300">
                Create an admin first, then staff for the same city and
                department, then file a citizen complaint.
              </p>
            </div>
            <button
              onClick={() => navigate("/signup")}
              className="mt-6 rounded-lg bg-white px-6 py-3 font-semibold text-slate-950 md:mt-0"
            >
              Get Started
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
        Grievio - Full-stack grievance management system
      </footer>
    </div>
  );
};

export default LandingPage;

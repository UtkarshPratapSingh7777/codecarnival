import React, { useMemo, useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  Search,
  Filter,
  MapPin,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  User,
  Users,
  MessageSquare,
  Calendar,
  ArrowLeft,
  UserPlus,
  TrendingUp,
  Activity,
  BarChart3,
} from "lucide-react";
import axios from "axios";
import ComplaintVerificationPage from "./ComplaintVerificationPage";
import { API_BASE_URL, extractErrorMessage } from "../utils/api";
import NotificationBanner from "../components/NotificationBanner";
const AdminDashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const adminData = location.state?.adminData;
  // console.log(adminData);
  const [currentView, setCurrentView] = useState("dashboard");
  const [complaints, setComplaints] = useState([]);
  const [staff, setStaff] = useState([]);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    if (adminData) {
      fetchComplaints();
      fetchStaff();
      fetchReport();
    }
  }, [adminData]);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const response = await axios.get(
        `${API_BASE_URL}/complaints/admin`,
        {
          headers: {
            Authorization: localStorage.getItem("token"),
          },
        }
      );
      setComplaints(response.data.complaints || []);
    } catch (error) {
      console.error("Error fetching complaints:", error);
      setNotification({ type: "error", message: extractErrorMessage(error, "Failed to load complaints") });
    } finally {
      setLoading(false);
    }
  };

  const fetchStaff = async () => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/admin/staff/all`,
        {
          headers: {
            Authorization: localStorage.getItem("token"),
          },
        }
      );
      setStaff(response.data.staff || []);
    } catch (error) {
      console.error("Error fetching staff:", error);
    }
  };

  const fetchReport = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/report/admin/summary`, {
        headers: {
          Authorization: localStorage.getItem("token"),
        },
      });
      setReport(response.data);
    } catch (error) {
      console.error("Error fetching admin report:", error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "resolved-stafflevel":
      case "resolved-adminlevel":
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case "in-progress":
        return <Clock className="w-5 h-5 text-blue-500" />;
      case "open":
        return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      case "escalated":
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "resolved-stafflevel":
      case "resolved-adminlevel":
        return "bg-green-100 text-green-800";
      case "in-progress":
        return "bg-blue-100 text-blue-800";
      case "open":
        return "bg-red-100 text-yellow-800";
      case "escalated":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusLabel = (status) => {
    const labels = {
      open: "Open",
      "in-progress": "In Progress",
      "resolved-stafflevel": "Resolved (Staff)",
      "resolved-adminlevel": "Resolved (Admin)",
      escalated: "Escalated",
    };
    return labels[status] || status;
  };

  const getDeptLabel = (dept) => {
    const labels = {
      roads: "Roads",
      water: "Water Supply",
      waste: "Waste Management",
      electricity: "Electricity",
      other: "Other",
    };
    return labels[dept] || dept;
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "high":
        return "bg-red-50 text-red-700 border-red-200";
      case "medium":
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "low":
        return "bg-green-50 text-green-700 border-green-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const filteredComplaints = complaints.filter((complaint) => {
    const matchesSearch =
      complaint.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      complaint.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      complaint.ticketId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter =
      filterStatus === "all" || complaint.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: complaints.length,
    open: complaints.filter((c) => c.status === "open").length,
    inProgress: complaints.filter((c) => c.status === "in-progress").length,
    resolved: complaints.filter((c) => c.status.includes("resolved")).length,
    unassigned: complaints.filter((c) => !c.assignedStaffId).length,
  };

  if (currentView === "analytics") {
    return (
      <AnalyticsView
        report={report}
        complaints={complaints}
        stats={stats}
        onBackToDashboard={() => setCurrentView("dashboard")}
        onRefreshReport={fetchReport}
        formatDate={formatDate}
        getDeptLabel={getDeptLabel}
        getStatusLabel={getStatusLabel}
        getPriorityColor={getPriorityColor}
      />
    );
  }

  if (currentView === "assign-complaint" && selectedComplaint) {
    return (
      <AssignComplaintView
        complaint={selectedComplaint}
        staff={staff}
        onBack={() => {
          setCurrentView("dashboard");
          setSelectedComplaint(null);
        }}
        onAssignSuccess={fetchComplaints}
      />
    );
  }
  if (currentView === "view-complaint" && selectedComplaint) {
    return (
      <ComplaintVerificationPage
        complaint={selectedComplaint}
        onBack={() => {
          setCurrentView("dashboard");
          setSelectedComplaint(null);
        }}
        // onVerifySuccess={fetchComplaints}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-slate-950">
      <header className="w-full border-b border-slate-200 bg-white/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <div className="w-10 h-10 bg-gradient-to-br from-green-300 to-green-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">G</span>
            </div>
                <div className="text-slate-950 font-bold text-2xl">
                  Grievio
                </div>
              </div>
              <p className="text-sm text-slate-600 mt-1">
                Department: {getDeptLabel(adminData?.dept)} | Location: {adminData?.location?.city}
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <ActivityBell userType="admin" />
              <div className="flex items-center space-x-3 bg-slate-100 rounded-lg px-4 py-2 border border-slate-200">
                <User className="w-5 h-5 text-slate-700" />
                <span className="text-sm font-medium text-slate-800">
                  {adminData?.name || "Admin"}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="px-5 py-2.5 bg-slate-950 text-white font-medium rounded-lg hover:bg-slate-800 transition cursor-pointer"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap gap-3 mb-8">
          <button
            onClick={() => setCurrentView("dashboard")}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${currentView === "dashboard" ? "border-slate-950 bg-slate-950 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
          >
            Overview
          </button>
          <button
            onClick={() => setCurrentView("analytics")}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${currentView === "analytics" ? "border-cyan-600 bg-cyan-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
          >
            Analytics
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Complaints</p>
                <p className="text-3xl font-bold text-slate-950 mt-2">{stats.total}</p>
              </div>
              <div className="bg-cyan-50 p-3 rounded-lg">
                <MessageSquare className="w-6 h-6 text-cyan-600" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Open</p>
                <p className="text-3xl font-bold text-amber-600 mt-2">{stats.open}</p>
              </div>
              <div className="bg-amber-50 p-3 rounded-lg">
                <AlertCircle className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">In Progress</p>
                <p className="text-3xl font-bold text-blue-600 mt-2">{stats.inProgress}</p>
              </div>
              <div className="bg-blue-50 p-3 rounded-lg">
                <Clock className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Resolved</p>
                <p className="text-3xl font-bold text-emerald-600 mt-2">{stats.resolved}</p>
              </div>
              <div className="bg-emerald-50 p-3 rounded-lg">
                <CheckCircle className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Unassigned</p>
                <p className="text-3xl font-bold text-orange-600 mt-2">{stats.unassigned}</p>
              </div>
              <div className="bg-orange-50 p-3 rounded-lg">
                <UserPlus className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </div>
        </div>

        {report && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 mb-6 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
              <div>
                <h2 className="text-xl font-bold text-slate-950 flex items-center gap-2">
                  <BarChart3 className="w-6 h-6" />
                  Department Analytics
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Live report generated from current complaints and staff load.
                </p>
              </div>
              <button
                onClick={fetchReport}
                className="self-start rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Refresh Report
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
                <p className="text-xs text-slate-500">Resolution Rate</p>
                <p className="text-2xl font-bold text-emerald-600">{report.summary.resolutionRate}%</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
                <p className="text-xs text-slate-500">Overdue Cases</p>
                <p className="text-2xl font-bold text-red-600">{report.summary.overdue}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
                <p className="text-xs text-slate-500">High Priority</p>
                <p className="text-2xl font-bold text-orange-600">{report.summary.byPriority?.high || 0}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
                <p className="text-xs text-slate-500">Staff Members</p>
                <p className="text-2xl font-bold text-cyan-600">{report.staffWorkload?.length || 0}</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-3">
                  <MapPin className="w-4 h-4" />
                  City Heatmap
                </div>
                <div className="space-y-2">
                  {(report.heatmap || []).map((item) => (
                    <div key={item.city} className="flex items-center justify-between text-sm">
                      <span className="text-slate-700">{item.city}</span>
                      <div className="flex items-center gap-2">
                        <div className="h-2.5 w-24 rounded-full bg-slate-200">
                          <div className="h-2.5 rounded-full bg-cyan-500" style={{ width: `${Math.min(100, item.value * 12)}%` }} />
                        </div>
                        <span className="text-slate-600">{item.value}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-3">
                  <BarChart3 className="w-4 h-4" />
                  Subcategory Breakdown
                </div>
                <div className="space-y-2">
                  {(report.subcategoryBreakdown || []).map((item) => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <span className="text-slate-700 capitalize">{item.name}</span>
                      <div className="flex items-center gap-2">
                        <div className="h-2.5 w-24 rounded-full bg-slate-200">
                          <div className="h-2.5 rounded-full bg-emerald-500" style={{ width: `${Math.min(100, item.value * 16)}%` }} />
                        </div>
                        <span className="text-slate-600">{item.value}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {report.staffWorkload?.length > 0 && (
              <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
                {report.staffWorkload.slice(0, 3).map((member) => (
                  <div key={member._id} className="rounded-lg border border-slate-200 bg-white p-4">
                    <p className="font-semibold text-slate-950">{member.name}</p>
                    <p className="text-xs text-slate-500">{member.email}</p>
                    <p className="mt-2 text-sm text-slate-700">Active load: {member.taskCount}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="rounded-xl border border-slate-200 bg-white p-6 mb-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <h2 className="text-xl font-bold text-slate-950 flex items-center gap-2">
              <Activity className="w-6 h-6" />
              Manage Complaints
            </h2>

            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1 sm:min-w-75">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by ticket ID, title..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                />
              </div>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 bg-slate-50 border border-slate-200 text-slate-900 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent cursor-pointer"
              >
                <option value="all">Status</option>
                <option value="open">Open</option>
                <option value="in-progress">In Progress</option>
                <option value="resolved-stafflevel">Resolved (Staff)</option>
                <option value="resolved-adminlevel">Resolved (Admin)</option>
                <option value="escalated">Escalated</option>
              </select>
            </div>
          </div>
        </div>
        <div className="space-y-4">
          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900 mx-auto mb-4"></div>
              <p className="text-slate-700">Loading complaints...</p>
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
              <AlertCircle className="w-16 h-16 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-950 mb-2">No complaints found</h3>
              <p className="text-slate-600">
                {searchTerm || filterStatus !== "all"
                  ? "Try adjusting your search or filters"
                  : "No complaints in your department yet"}
              </p>
            </div>
          ) : (
            filteredComplaints.map((complaint) => (
              <div
                key={complaint._id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition"
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-start gap-4">
                      {complaint.photoUrl && (
                        <img
                          src={complaint.photoUrl}
                          alt="Complaint"
                          className="w-24 h-24 rounded-lg object-cover border border-white/20"
                        />
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2 flex-wrap">
                          <span className="text-sm font-mono font-semibold text-cyan-700 bg-cyan-50 px-3 py-1 rounded-full border border-cyan-200">
                            {complaint.ticketId}
                          </span>
                          <span
                            className={`text-xs font-semibold px-3 py-1 rounded-full border ${getPriorityColor(
                              complaint.priority
                            )}`}
                          >
                            {complaint.priority.toUpperCase()}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full ${getStatusColor(
                              complaint.status
                            )}`}
                          >
                            {getStatusIcon(complaint.status)}
                            {getStatusLabel(complaint.status)}
                          </span>
                          {!complaint.assignedStaffId && (
                            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-orange-100 text-orange-800">
                              UNASSIGNED
                            </span>
                          )}
                        </div>

                        <h3 className="text-lg font-bold text-slate-950 mb-2">
                          {complaint.title}
                        </h3>
                        <p className="text-slate-600 text-sm mb-3 line-clamp-2">
                          {complaint.description}
                        </p>
                        {complaint.priorityReason && (
                          <p className="text-xs text-cyan-100/80 mb-3">
                            Priority: {complaint.prioritySource || "system"} - {complaint.priorityReason}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Filter className="w-4 h-4" />
                            {getDeptLabel(complaint.dept)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {complaint.location.city}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {formatDate(complaint.createdAt)}
                          </span>
                          {complaint.assignedStaffId && (
                            <span className="inline-flex items-center gap-1">
                              <User className="w-4 h-4" />
                              Staff: {complaint.assignedStaffId}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex lg:flex-col gap-2">
                    {complaint.assignedStaffId ? (
                      <button
                        onClick={() => {
                          setSelectedComplaint(complaint);
                          setCurrentView("view-complaint");
                        }}
                        className="px-4 py-2 bg-slate-950 text-white font-semibold rounded-lg hover:bg-slate-800 transition cursor-pointer"
                      >
                        View Details
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setSelectedComplaint(complaint);
                          setCurrentView("assign-complaint");
                        }}
                        className="px-4 py-2 bg-slate-950 text-white font-semibold rounded-lg hover:bg-slate-800 transition cursor-pointer flex items-center gap-2"
                      >
                        <UserPlus className="w-4 h-4" />
                        Assign
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const AnalyticsView = ({ report, complaints, stats, onBackToDashboard, onRefreshReport, formatDate, getDeptLabel, getStatusLabel, getPriorityColor }) => {
  const statusEntries = Object.entries(report?.summary?.byStatus || {});
  const priorityEntries = Object.entries(report?.summary?.byPriority || {});
  const heatmapEntries = report?.heatmap || [];
  const subcategoryEntries = report?.subcategoryBreakdown || [];
  const workloadEntries = report?.staffWorkload || [];
  const overdueEntries = report?.overdueComplaints || [];

  const trendData = useMemo(() => {
    const monthlyCounts = complaints.reduce((acc, complaint) => {
      if (!complaint.createdAt) return acc;
      const date = new Date(complaint.createdAt);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const sortedKeys = Object.keys(monthlyCounts).sort();
    return sortedKeys.slice(-6).map((key) => {
      const [year, month] = key.split("-");
      return {
        label: new Date(Number(year), Number(month) - 1).toLocaleString("en-IN", { month: "short" }),
        value: monthlyCounts[key],
      };
    });
  }, [complaints]);

  const maxTrendValue = Math.max(...trendData.map((entry) => entry.value), 1);
  const resolutionRate = report?.summary?.resolutionRate ?? 0;

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-slate-950">
      <header className="w-full border-b border-slate-200 bg-white/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-950">Admin Analytics</h1>
              <p className="text-sm text-slate-600 mt-1">Visual insights into complaint volume, urgency, and team workload.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={onBackToDashboard}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back to Dashboard
              </button>
              <button
                onClick={onRefreshReport}
                className="rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-2 text-sm font-semibold text-cyan-700 hover:bg-cyan-100"
              >
                Refresh Analytics
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Resolution Rate</p>
            <p className="mt-3 text-3xl font-bold text-emerald-600">{resolutionRate}%</p>
            <p className="mt-2 text-sm text-slate-500">Resolved complaints across the current department.</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Active Backlog</p>
            <p className="mt-3 text-3xl font-bold text-amber-600">{stats.open + stats.inProgress}</p>
            <p className="mt-2 text-sm text-slate-500">Open and in-progress cases still need attention.</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">High Priority</p>
            <p className="mt-3 text-3xl font-bold text-red-600">{report?.summary?.byPriority?.high || 0}</p>
            <p className="mt-2 text-sm text-slate-500">Urgent cases requiring immediate focus.</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Overdue Cases</p>
            <p className="mt-3 text-3xl font-bold text-slate-950">{report?.summary?.overdue || 0}</p>
            <p className="mt-2 text-sm text-slate-500">Complaints that have passed their due date.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-950">Complaint Trend</h2>
                <p className="text-sm text-slate-500">Recent complaint activity over the last six months.</p>
              </div>
            </div>
            <div className="flex items-end gap-3 h-44 rounded-xl bg-slate-50 p-4">
              {trendData.length === 0 ? (
                <p className="text-sm text-slate-500">No complaint history available yet.</p>
              ) : (
                trendData.map((entry) => (
                  <div key={entry.label} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full rounded-t-xl bg-gradient-to-t from-cyan-600 to-cyan-400" style={{ height: `${Math.max(16, (entry.value / maxTrendValue) * 100)}%` }} />
                    <span className="text-xs font-semibold text-slate-600">{entry.label}</span>
                    <span className="text-xs text-slate-500">{entry.value}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-950 mb-4">Status Distribution</h2>
            <div className="space-y-3">
              {statusEntries.length === 0 ? (
                <p className="text-sm text-slate-500">No status data yet.</p>
              ) : (
                statusEntries.map(([status, count]) => (
                  <div key={status}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700">{getStatusLabel(status)}</span>
                      <span className="text-slate-500">{count}</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100">
                      <div className="h-2.5 rounded-full bg-cyan-500" style={{ width: `${Math.max(8, (count / Math.max(complaints.length, 1)) * 100)}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-950">City Heatmap</h2>
                <p className="text-sm text-slate-500">Complaint concentration across cities.</p>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {heatmapEntries.length === 0 ? (
                <p className="text-sm text-slate-500 col-span-full">No city data yet.</p>
              ) : (
                heatmapEntries.map((item) => (
                  <div key={item.city} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-700">{item.city}</span>
                      <span className="text-slate-500">{item.value}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200">
                      <div className="h-2 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500" style={{ width: `${Math.min(100, item.value * 16)}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-950 mb-4">Priority Mix</h2>
            <div className="space-y-3">
              {priorityEntries.length === 0 ? (
                <p className="text-sm text-slate-500">No priority data yet.</p>
              ) : (
                priorityEntries.map(([priority, count]) => (
                  <div key={priority}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700 capitalize">{priority}</span>
                      <span className="text-slate-500">{count}</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100">
                      <div className="h-2.5 rounded-full bg-emerald-500" style={{ width: `${Math.max(8, (count / Math.max(complaints.length, 1)) * 100)}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-950 mb-4">Service Subcategories</h2>
            <div className="space-y-3">
              {subcategoryEntries.length === 0 ? (
                <p className="text-sm text-slate-500">No subcategory breakdown yet.</p>
              ) : (
                subcategoryEntries.map((item) => (
                  <div key={item.name}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700 capitalize">{item.name}</span>
                      <span className="text-slate-500">{item.value}</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100">
                      <div className="h-2.5 rounded-full bg-amber-500" style={{ width: `${Math.min(100, item.value * 12)}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-950 mb-4">Staff Workload</h2>
            <div className="space-y-3">
              {workloadEntries.length === 0 ? (
                <p className="text-sm text-slate-500">No staff workload data yet.</p>
              ) : (
                workloadEntries.map((member) => (
                  <div key={member._id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-800">{member.name}</span>
                      <span className="text-slate-500">{member.taskCount || 0} tasks</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-200">
                      <div className="h-2.5 rounded-full bg-violet-500" style={{ width: `${Math.min(100, (member.taskCount || 0) * 10)}%` }} />
                    </div>
                    <p className="mt-2 text-xs text-slate-500">{getDeptLabel(member.dept || "other")}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {overdueEntries.length > 0 && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-950 mb-4">Overdue Cases</h2>
            <div className="space-y-3">
              {overdueEntries.map((item) => (
                <div key={item._id} className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 p-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="font-semibold text-slate-800">{item.title}</p>
                    <p className="text-sm text-slate-500">{item.ticketId} • {getPriorityColor(item.priority)}</p>
                  </div>
                  <div className="text-sm text-slate-600">Due: {formatDate(item.dueDate)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const AssignComplaintView = ({ complaint, staff, onBack, onAssignSuccess }) => {
  const [assignmentMode, setAssignmentMode] = useState("manual");
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState(null);

  const handleManualAssign = async () => {
    if (!selectedStaffId) {
      setNotification({ type: "error", message: "Please select a staff member" });
      return;
    }

    setIsSubmitting(true);
    try {
      await axios.put(
        `${API_BASE_URL}/complaints/assign/${complaint._id}`,
        { staffId: selectedStaffId },
        {
          headers: {
            Authorization: localStorage.getItem("token"),
          },
        }
      );
      setNotification({ type: "success", message: "Complaint assigned successfully!" });
      onAssignSuccess();
      onBack();
    } catch (error) {
      console.error("Error assigning complaint:", error);
      setNotification({ type: "error", message: extractErrorMessage(error, "Failed to assign complaint") });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAutoAssign = async () => {
    setIsSubmitting(true);
    try {
      await axios.put(
        `${API_BASE_URL}/complaints/assign/${complaint._id}`,
        {},
        {
          headers: {
            Authorization: localStorage.getItem("token"),
          },
        }
      );
      setNotification({ type: "success", message: "Complaint auto-assigned successfully!" });
      onAssignSuccess();
      onBack();
    } catch (error) {
      console.error("Error auto-assigning complaint:", error);
      setNotification({ type: "error", message: extractErrorMessage(error, "Failed to auto-assign complaint") });
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredStaff = staff.filter(
    (s) =>
      s.dept === complaint.dept && s.location?.city === complaint.location?.city
  );

  return (
    <div className="min-h-screen bg-[linear-gradient(135deg,#f8fbff_0%,#eef4ff_48%,#f8fafc_100%)]">
      <header className="w-full border-b border-slate-200 bg-white/90 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="p-2 text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-lg transition cursor-pointer"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-slate-950">
                Assign Complaint to Staff
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Ticket ID: {complaint.ticketId}
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-950 mb-4">
                Complaint Details
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-slate-500">Title</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {complaint.title}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Department</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {complaint.dept}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Location</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {complaint.location.city}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Priority</p>
                  <p className="text-sm font-semibold text-slate-800 uppercase">
                    {complaint.priority}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Status</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {complaint.status}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-950 mb-6">
                Choose Assignment Method
              </h3>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <button
                  onClick={() => setAssignmentMode("manual")}
                  className={`p-4 rounded-lg border-2 transition cursor-pointer ${
                    assignmentMode === "manual"
                      ? "border-cyan-500 bg-cyan-50"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <User className="w-8 h-8 text-cyan-600 mx-auto mb-2" />
                  <p className="text-slate-900 font-semibold">Manual Assignment</p>
                  <p className="text-slate-500 text-xs mt-1">
                    Select specific staff
                  </p>
                </button>

                <button
                  onClick={() => setAssignmentMode("auto")}
                  className={`p-4 rounded-lg border-2 transition cursor-pointer ${
                    assignmentMode === "auto"
                      ? "border-cyan-500 bg-cyan-50"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <TrendingUp className="w-8 h-8 text-cyan-600 mx-auto mb-2" />
                  <p className="text-slate-900 font-semibold">Auto Assignment</p>
                  <p className="text-slate-500 text-xs mt-1">
                    Least workload staff
                  </p>
                </button>
              </div>

              {assignmentMode === "manual" && (
                <div>
                  <h4 className="text-slate-900 font-semibold mb-3">
                    Available Staff ({filteredStaff.length})
                  </h4>
                  {filteredStaff.length === 0 ? (
                    <p className="text-slate-500 text-center py-8">
                      No staff available for this department and location
                    </p>
                  ) : (
                    <div className="space-y-3 max-h-96 overflow-y-auto mb-6">
                      {filteredStaff.map((staffMember) => (
                        <div
                          key={staffMember._id}
                          onClick={() => setSelectedStaffId(staffMember._id)}
                          className={`p-4 rounded-lg border-2 transition cursor-pointer ${
                            selectedStaffId === staffMember._id
                              ? "border-cyan-500 bg-cyan-50"
                              : "border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-slate-900 font-semibold">
                                {staffMember.name}
                              </p>
                              <p className="text-slate-500 text-sm">
                                ID: {staffMember.staffId || staffMember._id}
                              </p>
                              <p className="text-slate-500 text-sm">
                                Current Load: {staffMember.taskCount || 0}{" "}
                                complaints
                              </p>
                            </div>
                            {selectedStaffId === staffMember._id && (
                              <CheckCircle className="w-6 h-6 text-cyan-600" />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={handleManualAssign}
                    disabled={isSubmitting || !selectedStaffId}
                    className="w-full px-6 py-3 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isSubmitting ? "Assigning..." : "Assign to Selected Staff"}
                  </button>
                </div>
              )}

              {assignmentMode === "auto" && (
                <div>
                  <div className="bg-cyan-50 border border-cyan-200 rounded-lg p-6 mb-6">
                    <h4 className="text-slate-900 font-semibold mb-2 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-cyan-600" />
                      Auto Assignment
                    </h4>
                    <p className="text-slate-600 text-sm">
                      This will automatically assign the complaint to the staff
                      member with the lowest current workload in the same
                      department and location.
                    </p>
                  </div>

                  <button
                    onClick={handleAutoAssign}
                    disabled={isSubmitting}
                    className="w-full px-6 py-3 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isSubmitting ? "Assigning..." : "Auto Assign to Staff"}
                  </button>
                </div>
              )}

              <button
                onClick={onBack}
                className="w-full mt-4 px-6 py-3 border-2 border-slate-200 text-slate-700 font-semibold rounded-lg hover:bg-slate-100 transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;

const ActivityBell = ({ userType }) => {
  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState([]);
  const [loading, setLoading] = React.useState(false);

  const fetchActivity = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/activity/${userType}?limit=10`, {
        headers: { Authorization: localStorage.getItem("token") },
      });
      setItems(res.data.items || []);
    } catch (e) {
      console.error("Error fetching activity:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) fetchActivity();
  }, [open]);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative p-2 text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-lg transition"
      >
        <Bell className="w-6 h-6" />
        {items.length > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white z-50 shadow-xl rounded-lg border border-slate-200">
          <div className="p-3 border-b border-slate-200 text-slate-950 font-semibold">Recent Notifications (up to 10)</div>
          <div className="max-h-80 overflow-y-auto">
            {loading ? (
              <div className="p-4 text-slate-600">Loading...</div>
            ) : items.length === 0 ? (
              <div className="p-4 text-slate-500">No recent activity</div>
            ) : (
              items.map((a) => (
                <div key={a._id} className="p-3 border-b border-slate-100 text-slate-700 text-sm">
                  <div>{a.message}</div>
                  <div className="text-xs text-slate-400 mt-1">{new Date(a.createdAt).toLocaleString()}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

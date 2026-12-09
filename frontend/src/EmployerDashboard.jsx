
import React, { useEffect, useState } from "react";

import {
  Users,
  Briefcase,
  Clock,
  MapPin,
  Mail,
  Phone,
  CalendarDays,
  Search,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertCircle,
  UserRound,
  IndianRupee
} from "lucide-react";

import "./EmployerDashboard.css";

function EmployerDashboard() {
  // Existing applicant states
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  // Replacement worker states
  const [replacementWorkers, setReplacementWorkers] = useState([]);
  const [replacementLoading, setReplacementLoading] = useState(true);
  const [replacementError, setReplacementError] = useState("");

  const [workerLocation, setWorkerLocation] = useState("");
  const [workerSkills, setWorkerSkills] = useState("");
  const [workerAvailability, setWorkerAvailability] = useState("");

  const safeApplications = Array.isArray(applications)
    ? applications
    : [];

  const safeReplacementWorkers = Array.isArray(replacementWorkers)
    ? replacementWorkers
    : [];

  // Fetch employer applications
  const fetchApplications = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "https://parttimehub-backend.onrender.com/api/applications/employer-list.php",
        {
          method: "GET",
          credentials: "include"
        }
      );

      const data = await response.json();

      console.log(
        "Employer applications API response:",
        JSON.stringify(data, null, 2)
      );

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load applicants."
        );
      }

      setApplications(
        Array.isArray(data.applications)
          ? data.applications
          : []
      );

    } catch (err) {
      console.error("Fetch applications error:", err);

      setApplications([]);
      setError(
        err.message || "Could not connect to the server."
      );

    } finally {
      setLoading(false);
    }
  };

  // Fetch replacement workers
  const fetchReplacementWorkers = async () => {
    setReplacementLoading(true);
    setReplacementError("");

    try {
      const params = new URLSearchParams();

      if (workerLocation.trim()) {
        params.append("location", workerLocation.trim());
      }

      if (workerSkills.trim()) {
        params.append("skills", workerSkills.trim());
      }

      if (workerAvailability.trim()) {
        params.append("availability", workerAvailability.trim());
      }

      const queryString = params.toString();

      const url =
       "https://parttimehub-backend.onrender.com/api/replacement-workers/list.php" +
        (queryString ? `?${queryString}` : "");

      const response = await fetch(url, {
        method: "GET",
        credentials: "include"
      });

      const data = await response.json();

      console.log(
        "Replacement workers API response:",
        JSON.stringify(data, null, 2)
      );

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load replacement workers."
        );
      }

      setReplacementWorkers(
        Array.isArray(data.workers)
          ? data.workers
          : []
      );

    } catch (err) {
      console.error("Replacement workers error:", err);

      setReplacementWorkers([]);

      setReplacementError(
        err.message || "Could not load replacement workers."
      );

    } finally {
      setReplacementLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
    fetchReplacementWorkers();
  }, []);

  // Update application status
  const updateApplicationStatus = async (
    applicationId,
    status
  ) => {
    setUpdatingId(applicationId);
    setError("");

    try {
      const response = await fetch(
        "https://parttimehub-backend.onrender.com/api/applications/update-status.php",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            application_id: applicationId,
            status: status
          })
        }
      );

      const data = await response.json();

      console.log(
        "Update application API response:",
        JSON.stringify(data, null, 2)
      );

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to update application status."
        );
      }

      setApplications((previousApplications) => {
        const currentApplications = Array.isArray(previousApplications)
          ? previousApplications
          : [];

        return currentApplications.map((app) =>
          String(app.application_id) === String(applicationId)
            ? { ...app, status: data.status || status }
            : app
        );
      });

    } catch (err) {
      console.error("Update application error:", err);

      setError(
        err.message || "Could not connect to the server."
      );

    } finally {
      setUpdatingId(null);
      setConfirmAction(null);
    }
  };

  // Search applicants
  const filteredApplications = safeApplications.filter((app) => {
    const applicantName = String(app.applicant_name || "");
    const jobTitle = String(app.job_title || "");
    const location = String(app.applicant_location || "");

    const searchText = search.toLowerCase();

    return (
      applicantName.toLowerCase().includes(searchText) ||
      jobTitle.toLowerCase().includes(searchText) ||
      location.toLowerCase().includes(searchText)
    );
  });

  // Application statistics
  const pendingCount = safeApplications.filter(
    app => app.status === "pending"
  ).length;

  const acceptedCount = safeApplications.filter(
    app => app.status === "accepted"
  ).length;

  const rejectedCount = safeApplications.filter(
    app => app.status === "rejected"
  ).length;

  // Applicant initials
  const getInitials = (name) => {
    return (
      name
        ?.split(" ")
        .map(word => word[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "AP"
    );
  };

  // Format application date
  const formatDate = (date) => {
    if (!date) return "Date not available";

    const formattedDate = new Date(
      String(date).replace(" ", "T")
    );

    if (Number.isNaN(formattedDate.getTime())) {
      return "Date not available";
    }

    return formattedDate.toLocaleDateString("en-IN");
  };

  // Format salary
  const formatSalary = (worker) => {
    const minimum = worker.preferred_salary_min;
    const maximum = worker.preferred_salary_max;
    const type = worker.preferred_salary_type;

    if (minimum === null && maximum === null) {
      return "Not specified";
    }

    const minText =
      minimum !== null ? `₹${Number(minimum).toLocaleString("en-IN")}` : "";

    const maxText =
      maximum !== null ? `₹${Number(maximum).toLocaleString("en-IN")}` : "";

    const range =
      minText && maxText
        ? `${minText} - ${maxText}`
        : minText || maxText;

    return `${range} ${type || ""}`.trim();
  };

  // Open confirmation popup
  const openConfirmation = (
    applicationId,
    status,
    applicantName
  ) => {
    setConfirmAction({
      applicationId,
      status,
      applicantName
    });
  };

  // Clear replacement worker filters
  const clearWorkerFilters = () => {
    setWorkerLocation("");
    setWorkerSkills("");
    setWorkerAvailability("");
  };

  return (
    <div className="employer-applicants">

      {/* Header */}
      <div className="applicants-header">

        <div>
          <span className="applicants-label">
            EMPLOYER WORKSPACE
          </span>

          <h1>Applicants</h1>

          <p>
            Review candidates and manage your job applications.
          </p>
        </div>

        <button
          className="refresh-applicants"
          onClick={() => {
            fetchApplications();
            fetchReplacementWorkers();
          }}
          disabled={loading || replacementLoading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>

      </div>

      {/* Statistics */}
      <div className="applicant-stats">

        <div className="applicant-stat-card">
          <div className="stat-icon purple">
            <Users size={22} />
          </div>

          <div>
            <p>Total Applications</p>
            <h2>{safeApplications.length}</h2>
          </div>
        </div>

        <div className="applicant-stat-card">
          <div className="stat-icon orange">
            <Clock size={22} />
          </div>

          <div>
            <p>Pending</p>
            <h2>{pendingCount}</h2>
          </div>
        </div>

        <div className="applicant-stat-card">
          <div className="stat-icon green">
            <Briefcase size={22} />
          </div>

          <div>
            <p>Accepted</p>
            <h2>{acceptedCount}</h2>
          </div>
        </div>

        <div className="applicant-stat-card">
          <div className="stat-icon red">
            <Users size={22} />
          </div>

          <div>
            <p>Rejected</p>
            <h2>{rejectedCount}</h2>
          </div>
        </div>

      </div>

      {/* Replacement Worker Finder */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e9e4f2",
          borderRadius: "16px",
          padding: "24px",
          marginBottom: "28px"
        }}
      >

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "15px",
            marginBottom: "20px"
          }}
        >

          <div>
            <span
              style={{
                color: "#8b5cf6",
                fontSize: "12px",
                fontWeight: "700",
                letterSpacing: "1px"
              }}
            >
              SMART WORKER FINDER
            </span>

            <h2 style={{ margin: "7px 0" }}>
              Replacement Workers
            </h2>

            <p style={{ margin: 0, color: "#777" }}>
              Find available workers for temporary replacement jobs.
            </p>
          </div>

          <div
            style={{
              background: "#f2edff",
              color: "#7041c6",
              padding: "10px 16px",
              borderRadius: "10px",
              fontWeight: "600"
            }}
          >
            {safeReplacementWorkers.length} Workers Found
          </div>

        </div>

        {/* Replacement Worker Filters */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "12px",
            marginBottom: "16px"
          }}
        >

          <div style={{ position: "relative" }}>
            <MapPin
              size={17}
              style={{
                position: "absolute",
                left: "12px",
                top: "14px",
                color: "#888"
              }}
            />

            <input
              type="text"
              placeholder="Search location..."
              value={workerLocation}
              onChange={(e) => setWorkerLocation(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") fetchReplacementWorkers();
              }}
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "12px 12px 12px 38px",
                border: "1px solid #ded8eb",
                borderRadius: "9px",
                outlineColor: "#9b72e8"
              }}
            />
          </div>

          <div style={{ position: "relative" }}>
            <Search
              size={17}
              style={{
                position: "absolute",
                left: "12px",
                top: "14px",
                color: "#888"
              }}
            />

            <input
              type="text"
              placeholder="Search skills..."
              value={workerSkills}
              onChange={(e) => setWorkerSkills(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") fetchReplacementWorkers();
              }}
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "12px 12px 12px 38px",
                border: "1px solid #ded8eb",
                borderRadius: "9px",
                outlineColor: "#9b72e8"
              }}
            />
          </div>

          <div style={{ position: "relative" }}>
            <CalendarDays
              size={17}
              style={{
                position: "absolute",
                left: "12px",
                top: "14px",
                color: "#888"
              }}
            />

            <input
              type="text"
              placeholder="Days or hours..."
              value={workerAvailability}
              onChange={(e) => setWorkerAvailability(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") fetchReplacementWorkers();
              }}
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "12px 12px 12px 38px",
                border: "1px solid #ded8eb",
                borderRadius: "9px",
                outlineColor: "#9b72e8"
              }}
            />
          </div>

        </div>

        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            marginBottom: "22px"
          }}
        >

          <button
            onClick={fetchReplacementWorkers}
            disabled={replacementLoading}
            style={{
              background: "#8052d6",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              padding: "11px 20px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}
          >
            <Search size={16} />
            Search Workers
          </button>

          <button
            onClick={clearWorkerFilters}
            style={{
              background: "#f3f0f8",
              color: "#514568",
              border: "none",
              borderRadius: "8px",
              padding: "11px 18px",
              cursor: "pointer"
            }}
          >
            Clear Filters
          </button>

        </div>

        {/* Replacement Worker Error */}
        {replacementError && (
          <div
            style={{
              background: "#fff0f0",
              color: "#c0392b",
              padding: "13px",
              borderRadius: "8px",
              marginBottom: "16px"
            }}
          >
            {replacementError}
          </div>
        )}

        {/* Replacement Worker Loading */}
        {replacementLoading && (
          <div
            style={{
              textAlign: "center",
              padding: "25px",
              color: "#777"
            }}
          >
            Loading replacement workers...
          </div>
        )}

        {/* No Replacement Workers */}
        {!replacementLoading &&
          !replacementError &&
          safeReplacementWorkers.length === 0 && (

            <div
              style={{
                textAlign: "center",
                padding: "35px 15px",
                background: "#faf9fd",
                borderRadius: "12px"
              }}
            >
              <UserRound
                size={40}
                color="#a78bfa"
              />

              <h3>No replacement workers found</h3>

              <p style={{ color: "#777" }}>
                Try changing your filters or check again later.
              </p>
            </div>

          )}

        {/* Replacement Worker Cards */}
        {!replacementLoading &&
          !replacementError &&
          safeReplacementWorkers.length > 0 && (

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: "18px"
              }}
            >

              {safeReplacementWorkers.map((worker) => (

                <div
                  key={worker.id}
                  style={{
                    border: "1px solid #e7e0f2",
                    borderRadius: "12px",
                    padding: "19px",
                    background: "#fff"
                  }}
                >

                  {/* Worker Name */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      marginBottom: "16px"
                    }}
                  >

                    <div
                      style={{
                        width: "46px",
                        height: "46px",
                        borderRadius: "50%",
                        background: "#eee7ff",
                        color: "#7547c5",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: "700",
                        fontSize: "17px"
                      }}
                    >
                      {getInitials(worker.name)}
                    </div>

                    <div>
                      <h3 style={{ margin: "0 0 5px" }}>
                        {worker.name || "Unknown Worker"}
                      </h3>

                      <span
                        style={{
                          color: "#188754",
                          fontSize: "12px",
                          fontWeight: "600"
                        }}
                      >
                        Available for replacement
                      </span>
                    </div>

                  </div>

                  {/* Contact Details */}
                  <div
                    style={{
                      display: "grid",
                      gap: "10px",
                      fontSize: "13px",
                      color: "#555",
                      marginBottom: "17px"
                    }}
                  >

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "9px",
                        overflowWrap: "anywhere"
                      }}
                    >
                      <Mail size={16} color="#8b5cf6" />
                      {worker.email || "Email not provided"}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "9px"
                      }}
                    >
                      <Phone size={16} color="#8b5cf6" />
                      {worker.phone || "Phone not provided"}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "9px"
                      }}
                    >
                      <MapPin size={16} color="#8b5cf6" />
                      {worker.location ||
                        worker.preferred_location ||
                        "Location not provided"}
                    </div>

                  </div>

                  {/* Skills */}
                  <div style={{ marginBottom: "15px" }}>

                    <h4 style={{ margin: "0 0 9px", fontSize: "14px" }}>
                      Skills
                    </h4>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "6px"
                      }}
                    >

                      {worker.skills
                        ? worker.skills.split(",").map((skill, index) => (
                            <span
                              key={index}
                              style={{
                                background: "#f1edfa",
                                color: "#6845a4",
                                padding: "5px 9px",
                                borderRadius: "6px",
                                fontSize: "11px"
                              }}
                            >
                              {skill.trim()}
                            </span>
                          ))
                        : <span style={{ color: "#888" }}>Not provided</span>
                      }

                    </div>

                  </div>

                  {/* Availability */}
                  <div style={{ marginBottom: "15px" }}>

                    <h4 style={{ margin: "0 0 7px", fontSize: "14px" }}>
                      Available Days
                    </h4>

                    <p style={{ margin: 0, fontSize: "13px", color: "#555" }}>
                      {worker.available_days || "Not specified"}
                    </p>

                    <h4 style={{ margin: "12px 0 7px", fontSize: "14px" }}>
                      Available Hours
                    </h4>

                    <p style={{ margin: 0, fontSize: "13px", color: "#555" }}>
                      {worker.available_hours || worker.availability || "Not specified"}
                    </p>

                  </div>

                  {/* Preferred Salary */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "7px",
                      background: "#f7f4fc",
                      padding: "11px",
                      borderRadius: "8px",
                      color: "#6845a4",
                      fontSize: "13px",
                      fontWeight: "600"
                    }}
                  >
                    <IndianRupee size={16} />
                    Expected Salary: {formatSalary(worker)}
                  </div>

                </div>

              ))}

            </div>

          )}

      </div>

      {/* Applicants Section */}
      <div className="applicants-section">

        <div className="applicants-section-header">

          <div>
            <h2>All Applicants</h2>
            <p>
              People who have applied for your jobs
            </p>
          </div>

          <div className="applicant-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search applicants..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

        </div>

        {/* Applicant Error */}
        {error && (
          <div className="applicant-error">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="applicant-message">
            Loading applicants...
          </div>
        )}

        {/* Empty State */}
        {!loading &&
          !error &&
          filteredApplications.length === 0 && (
            <div className="applicant-empty">

              <Users size={38} />

              <h3>No applicants found</h3>

              <p>
                Try another search or check back later.
              </p>

            </div>
          )}

        {/* Applicant Cards */}
        {!loading && !error && (
          <div className="applicant-list">

            {filteredApplications.map((app) => (

              <div
                className="applicant-card"
                key={app.application_id}
              >

                {/* Applicant Profile */}
                <div className="applicant-card-top">

                  <div className="applicant-profile">

                    <div className="applicant-avatar">
                      {getInitials(app.applicant_name)}
                    </div>

                    <div>
                      <h3>
                        {app.applicant_name || "Unknown Applicant"}
                      </h3>

                      <p>
                        Applicant ID: #{app.applicant_id || "N/A"}
                      </p>
                    </div>

                  </div>

                  <span
                    className={`application-status ${app.status || "pending"}`}
                  >
                    {app.status || "pending"}
                  </span>

                </div>

                {/* Job Details */}
                <div className="applicant-job">

                  <Briefcase size={17} />

                  <div>
                    <span>Applied for</span>

                    <h4>
                      {app.job_title || "Job title unavailable"}
                    </h4>
                  </div>

                </div>

                {/* Contact Details */}
                <div className="applicant-details">

                  <div>
                    <Mail size={16} />
                    <span>
                      {app.applicant_email || "Email not provided"}
                    </span>
                  </div>

                  <div>
                    <Phone size={16} />
                    <span>
                      {app.applicant_phone || "Not provided"}
                    </span>
                  </div>

                  <div>
                    <MapPin size={16} />
                    <span>
                      {app.applicant_location || "Location not provided"}
                    </span>
                  </div>

                  <div>
                    <CalendarDays size={16} />
                    <span>
                      Applied on {formatDate(app.applied_at)}
                    </span>
                  </div>

                </div>

                {/* Skills and Availability */}
                <div className="applicant-extra">

                  <div className="applicant-info-block">

                    <h4>Skills</h4>

                    <div className="skill-tags">

                      {app.skills
                        ? app.skills.split(",").map((skill, index) => (
                            <span key={index}>
                              {skill.trim()}
                            </span>
                          ))
                        : <span>Not provided</span>
                      }

                    </div>

                  </div>

                  <div className="applicant-info-block">

                    <h4>Availability</h4>

                    <p>
                      {app.availability || "Not provided"}
                    </p>

                  </div>

                </div>

                {/* Accept and Reject */}
                {app.status === "pending" && (

                  <div className="applicant-actions">

                    <button
                      className="accept-applicant-btn"
                      onClick={() =>
                        openConfirmation(
                          app.application_id,
                          "accepted",
                          app.applicant_name
                        )
                      }
                      disabled={updatingId !== null}
                    >
                      <CheckCircle size={17} />
                      Accept
                    </button>

                    <button
                      className="reject-applicant-btn"
                      onClick={() =>
                        openConfirmation(
                          app.application_id,
                          "rejected",
                          app.applicant_name
                        )
                      }
                      disabled={updatingId !== null}
                    >
                      <XCircle size={17} />
                      Reject
                    </button>

                  </div>

                )}

              </div>

            ))}

          </div>
        )}

      </div>

      {/* Custom Confirmation Popup */}
      {confirmAction && (

        <div
          className="status-modal-overlay"
          onClick={() => setConfirmAction(null)}
        >

          <div
            className="status-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div
              className={`status-modal-icon ${confirmAction.status}`}
            >
              {confirmAction.status === "accepted"
                ? <CheckCircle size={30} />
                : <AlertCircle size={30} />
              }
            </div>

            <h2>
              {confirmAction.status === "accepted"
                ? "Accept Applicant?"
                : "Reject Applicant?"
              }
            </h2>

            <p>
              Are you sure you want to{" "}
              {confirmAction.status === "accepted"
                ? "accept"
                : "reject"}{" "}
              <strong>
                {confirmAction.applicantName}
              </strong>?
            </p>

            <div className="status-modal-actions">

              <button
                className="status-cancel-btn"
                onClick={() => setConfirmAction(null)}
                disabled={updatingId !== null}
              >
                Cancel
              </button>

              <button
                className={`status-confirm-btn ${confirmAction.status}`}
                onClick={() =>
                  updateApplicationStatus(
                    confirmAction.applicationId,
                    confirmAction.status
                  )
                }
                disabled={updatingId !== null}
              >
                {updatingId !== null
                  ? "Updating..."
                  : confirmAction.status === "accepted"
                    ? "Confirm Accept"
                    : "Confirm Reject"
                }
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}

export default EmployerDashboard;

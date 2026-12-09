
import React, { useEffect, useState } from "react";

import {
  Briefcase,
  MapPin,
  Clock,
  Users,
  PlusCircle,
  RefreshCw,
  Lock,
  LockOpen,
  X,
  AlertTriangle,
  CheckCircle
} from "lucide-react";

import "./EmployerJobs.css";

function EmployerJobs({ user, onDashboard, onPostJob, onApplicants }) {

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [updatingJob, setUpdatingJob] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);

  // Fetch employer jobs
  const fetchJobs = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "https://parttimehub-backend.onrender.com/api/jobs/employer-list.php",
        {
          method: "GET",
          credentials: "include"
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load jobs.");
      }

      setJobs(data.jobs || []);

    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  // Open confirmation modal
  const updateJobStatus = (job) => {
    setError("");
    setSuccessMessage("");
    setSelectedJob(job);
  };

  // Confirm Close or Reopen
  const confirmJobStatus = async () => {

    if (!selectedJob) return;

    const job = selectedJob;

    const newStatus =
      job.status === "active" ? "closed" : "active";

    setUpdatingJob(job.id);
    setError("");
    setSuccessMessage("");
    setSelectedJob(null);

    try {

      const response = await fetch(
        "https://parttimehub-backend.onrender.com/api/jobs/update-status.php",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            job_id: job.id,
            status: newStatus
          })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update job status.");
      }

      await fetchJobs();

      setSuccessMessage(
        data.message || "Job status updated successfully."
      );

    } catch (err) {

      setError(err.message || "Something went wrong.");

    } finally {

      setUpdatingJob(null);

    }
  };

  const activeJobs = jobs.filter(
    job => job.status === "active"
  );

  const closedJobs = jobs.filter(
    job => job.status === "closed"
  );

  return (

    <div className="employer-jobs-page">

      {/* Header */}

      <header className="employer-jobs-header">

        <div>
          <span className="employer-jobs-label">
            EMPLOYER ACCOUNT
          </span>

          <h1>Manage Jobs</h1>

          <p>Welcome, {user?.name}!</p>
        </div>

        <button
          className="employer-post-job-btn"
          onClick={onPostJob}
        >
          <PlusCircle size={17} />
          Post a Job
        </button>

      </header>

      {/* Statistics */}

      <section className="employer-job-stats">

        <div className="employer-job-stat-card">
          <div className="employer-job-stat-icon">
            <Briefcase size={21} />
          </div>
          <h2>{jobs.length}</h2>
          <p>Total Jobs</p>
        </div>

        <div className="employer-job-stat-card">
          <div className="employer-job-stat-icon active-icon">
            <Briefcase size={21} />
          </div>
          <h2>{activeJobs.length}</h2>
          <p>Active Jobs</p>
        </div>

        <div className="employer-job-stat-card">
          <div className="employer-job-stat-icon closed-icon">
            <Briefcase size={21} />
          </div>
          <h2>{closedJobs.length}</h2>
          <p>Closed Jobs</p>
        </div>

      </section>

      {/* Job Listings */}

      <section className="employer-job-list-section">

        <div className="employer-job-list-heading">

          <div>
            <h2>Your Job Listings</h2>
            <p>View and manage the jobs you have posted.</p>
          </div>

          <button
            className="employer-refresh-btn"
            onClick={fetchJobs}
            disabled={loading || updatingJob !== null}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

        </div>

        {/* Success Message */}

        {successMessage && (
          <div className="employer-job-success">
            <CheckCircle size={18} />
            <span>{successMessage}</span>
            <button
              onClick={() => setSuccessMessage("")}
              aria-label="Dismiss message"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Error Message */}

        {!loading && error && (
          <div className="employer-jobs-error">
            <p>{error}</p>
            <button onClick={fetchJobs}>Try Again</button>
          </div>
        )}

        {loading && (
          <p className="employer-jobs-message">
            Loading your jobs...
          </p>
        )}

        {!loading && !error && jobs.length === 0 && (
          <div className="employer-jobs-empty">

            <Briefcase size={40} />

            <h3>No Jobs Posted Yet</h3>

            <p>Your posted jobs will appear here.</p>

            <button
              className="employer-post-job-btn"
              onClick={onPostJob}
            >
              <PlusCircle size={17} />
              Post Your First Job
            </button>

          </div>
        )}

        {!loading && !error && jobs.length > 0 && (

          <div className="employer-job-grid">

            {jobs.map(job => (

              <article
                className="employer-job-card"
                key={job.id}
              >

                <div className="employer-job-card-top">

                  <div className="employer-job-card-icon">
                    <Briefcase size={23} />
                  </div>

                  <span
                    className={`employer-job-status ${
                      job.status === "active"
                        ? "status-active"
                        : "status-closed"
                    }`}
                  >
                    {job.status}
                  </span>

                </div>

                <h3>{job.title}</h3>

                <p className="employer-job-category">
                  {String(job.job_category || "").replace("_", " ")}
                </p>

                <div className="employer-job-details">

                  <span>
                    <MapPin size={15} />
                    {job.location || "Location not specified"}
                  </span>

                  <span>
                    <Clock size={15} />
                    {job.working_hours || job.work_type || "Hours not specified"}
                  </span>

                  <span>
                    <Users size={15} />
                    {job.applicant_count ?? 0} Applicants
                  </span>

                </div>

                <div className="employer-job-card-footer">

                  <strong>
                    {job.salary !== null && job.salary !== ""
                      ? `₹${job.salary}`
                      : "Salary not specified"}
                  </strong>

                  <button
                    className="employer-view-applicants-btn"
                    onClick={onApplicants}
                  >
                    View Applicants
                  </button>

                </div>

                <button
                  className={`employer-job-toggle-btn ${
                    job.status === "active"
                      ? "close-job-btn"
                      : "reopen-job-btn"
                  }`}
                  onClick={() => updateJobStatus(job)}
                  disabled={updatingJob !== null}
                >

                  {updatingJob === job.id ? (
                    "Updating..."
                  ) : job.status === "active" ? (
                    <>
                      <Lock size={15} />
                      Close Job
                    </>
                  ) : (
                    <>
                      <LockOpen size={15} />
                      Reopen Job
                    </>
                  )}

                </button>

              </article>

            ))}

          </div>

        )}

      </section>

      {/* Custom Confirmation Modal */}

      {selectedJob && (

        <div
          className="job-confirm-overlay"
          onClick={() => setSelectedJob(null)}
        >

          <div
            className="job-confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <button
              className="job-confirm-close"
              onClick={() => setSelectedJob(null)}
              aria-label="Close popup"
            >
              <X size={19} />
            </button>

            <div className="job-confirm-icon">
              <AlertTriangle size={27} />
            </div>

            <h2>
              {selectedJob.status === "active"
                ? "Close This Job?"
                : "Reopen This Job?"}
            </h2>

            <p className="job-confirm-description">
              Are you sure you want to{" "}
              {selectedJob.status === "active"
                ? "close"
                : "reopen"}{" "}
              this job?
            </p>

            <div className="job-confirm-job-details">
              <Briefcase size={18} />
              <span>{selectedJob.title}</span>
            </div>

            <p className="job-confirm-note">
              {selectedJob.status === "active"
                ? "Closing this job will stop new applications from being submitted."
                : "Reopening this job will allow job seekers to apply again."}
            </p>

            <div className="job-confirm-actions">

              <button
                className="job-confirm-cancel"
                onClick={() => setSelectedJob(null)}
              >
                Cancel
              </button>

              <button
                className={`job-confirm-submit ${
                  selectedJob.status === "active"
                    ? "confirm-close-job"
                    : "confirm-reopen-job"
                }`}
                onClick={confirmJobStatus}
              >
                {selectedJob.status === "active"
                  ? "Yes, Close Job"
                  : "Yes, Reopen Job"}
              </button>

            </div>

          </div>

        </div>

      )}

    </div>

  );
}

export default EmployerJobs;

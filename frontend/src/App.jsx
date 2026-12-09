
import React, { useEffect, useRef, useState } from "react";

import {
  Search,
  MapPin,
  Clock,
  Briefcase,
  Bookmark,
  Home,
  User,
  Settings,
  PlusCircle,
  LogOut,
  X,
  ArrowRight
} from "lucide-react";

import Register from "./Register";
import Login from "./Login";
import PostJob from "./PostJob";
import JobSeekerDashboard from "./JobSeekerDashboard";
import EmployerDashboard from "./EmployerDashboard";
import EmployerJobs from "./EmployerJobs";

import "./App.css";

const API = "https://parttimehub-backend.onrender.com/api";

function App() {
  const [page, setPage] = useState("home");
  const [search, setSearch] = useState("");
  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobsError, setJobsError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedJob, setSelectedJob] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  const jobsSectionRef = useRef(null);

  // Load active jobs from database
  const fetchJobs = async () => {
    setLoadingJobs(true);
    setJobsError("");

    try {
      const response = await fetch(`${API}/jobs/list.php`, {
        credentials: "include"
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setJobs(Array.isArray(result.jobs) ? result.jobs : []);
      } else {
        setJobsError(result.message || "Unable to load jobs.");
      }
    } catch (error) {
      console.error("Job loading error:", error);
      setJobsError("Unable to connect to the server. Please try again.");
    } finally {
      setLoadingJobs(false);
    }
  };

  useEffect(() => {
    if (page === "home") {
      fetchJobs();
    }
  }, [page]);

  // Successful login
  const handleLoginSuccess = (user) => {
    setCurrentUser(user);

    if (user.role === "employer") {
      setPage("employerDashboard");
    } else if (user.role === "job_seeker") {
      setPage("jobSeekerDashboard");
    } else {
      setPage("home");
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      await fetch(`${API}/auth/logout.php`, {
        method: "POST",
        credentials: "include"
      });
    } catch (error) {
      console.error("Logout error:", error);
    }

    setCurrentUser(null);
    setSelectedJob(null);
    setSearch("");
    setSelectedCategory("all");
    setPage("home");
  };

  // Employer navigation
  const goToEmployerDashboard = () => {
    setPage("employerDashboard");
  };

  const goToPostJob = () => {
    setPage("postjob");
  };

  const goToManageJobs = () => {
    setPage("manageJobs");
  };

  const goToApplicants = () => {
    setPage("applicants");
  };

  // Navigate to jobs section
  const goToJobs = () => {
    setPage("home");

    setTimeout(() => {
      jobsSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }, 100);
  };

  // Category selection
  const chooseCategory = (category) => {
    setSelectedCategory(category);
    goToJobs();
  };

  // Category matching
  const categoryMatches = (job) => {
    if (selectedCategory === "all") return true;

    return job.job_category === selectedCategory;
  };

  // Search and category filtering
  const filteredJobs = jobs.filter((job) => {
    const searchText = search.toLowerCase().trim();

    const matchesSearch =
      !searchText ||
      [
        job.title,
        job.location,
        job.job_category,
        job.employer_name,
        job.description
      ].some((value) =>
        String(value || "").toLowerCase().includes(searchText)
      );

    return matchesSearch && categoryMatches(job);
  });

  // Work type formatting
  const formatWorkType = (type) => {
    const types = {
      one_day: "One Day",
      part_time: "Part Time",
      weekend: "Weekend",
      temporary: "Temporary",
      recurring: "Recurring"
    };

    return types[type] || type || "Flexible";
  };

  // Salary formatting
  const formatSalary = (job) => {
    if (
      job.salary === null ||
      job.salary === undefined ||
      job.salary === ""
    ) {
      return "Salary not specified";
    }

    const salaryType = job.salary_type
      ? `/${job.salary_type}`
      : "";

    return `₹${job.salary}${salaryType}`;
  };

  // Work mode formatting
  const formatWorkMode = (mode) => {
    return mode === "remote" ? "Remote" : "In Person";
  };

  // Login-required navigation
  const requireLogin = () => {
    if (!currentUser) {
      setPage("login");
    }
  };

  // Registration page
  if (page === "register") {
    return (
      <Register
        onBack={() => setPage("home")}
        onLogin={() => setPage("login")}
      />
    );
  }

  // Login page
  if (page === "login") {
    return (
      <Login
        onBack={() => setPage("home")}
        onRegister={() => setPage("register")}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  // Job seeker dashboard
  if (page === "jobSeekerDashboard") {
    return (
      <JobSeekerDashboard
        user={currentUser}
        onLogout={handleLogout}
      />
    );
  }

  // =====================================================
  // EMPLOYER DASHBOARD - PERMANENT SIDEBAR
  // Only the right-side content changes during navigation
  // =====================================================

  const employerPages = [
    "employerDashboard",
    "postjob",
    "manageJobs",
    "applicants"
  ];

  if (employerPages.includes(page)) {
    if (currentUser?.role !== "employer") {
      return (
        <div className="main">
          <h2>Please sign in with an employer account.</h2>

          <button onClick={() => setPage("login")}>
            Sign In
          </button>
        </div>
      );
    }

    const employerInitial =
      (currentUser?.name || "E").trim().charAt(0).toUpperCase();

    const pageTitles = {
      employerDashboard: "Employer Dashboard",
      postjob: "Post a Job",
      manageJobs: "Manage Jobs",
      applicants: "Applicants"
    };

    return (
      <div className="app">

        {/* PERMANENT LEFT SIDEBAR */}
        <aside className="sidebar">
          <h2 className="logo">
            PartTime<span>Hub</span>
          </h2>

          <nav>
            <a
              className={page === "employerDashboard" ? "active" : ""}
              onClick={goToEmployerDashboard}
            >
              <Home size={19} />
              Dashboard
            </a>

            <a
              className={page === "postjob" ? "active" : ""}
              onClick={goToPostJob}
            >
              <PlusCircle size={19} />
              Post a Job
            </a>

            <a
              className={page === "manageJobs" ? "active" : ""}
              onClick={goToManageJobs}
            >
              <Briefcase size={19} />
              Manage Jobs
            </a>

            <a
              className={page === "applicants" ? "active" : ""}
              onClick={goToApplicants}
            >
              <User size={19} />
              Applicants
            </a>
          </nav>

          <div className="sidebar-bottom">
            <h4>Hire flexible workers!</h4>

            <p>
              Find people who match your job requirements.
            </p>
          </div>
        </aside>

        {/* RIGHT-SIDE CONTENT */}
        <main className="main">

          {/* COMMON HEADER */}
          <header className="topbar">
            <div>
              <h3>{pageTitles[page]}</h3>
              <p>Welcome, {currentUser?.name}!</p>
            </div>

            <div className="top-actions">
              <div style={employerProfileStyle}>
                <div style={employerAvatarStyle}>
                  {employerInitial}
                </div>

                <span>
                  {currentUser?.name || "Employer"}
                </span>
              </div>

              <button
                className="profile-button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          </header>

          {/* DASHBOARD CONTENT */}
          {page === "employerDashboard" && (
            <>
              <section className="hero">
                <div>
                  <span className="tag">
                    EMPLOYER ACCOUNT
                  </span>

                  <h1>Manage Your Hiring</h1>

                  <p>
                    Post part-time jobs and connect with
                    suitable candidates.
                  </p>

                  <button
                    className="profile-button"
                    onClick={goToPostJob}
                  >
                    <PlusCircle size={17} />
                    Post a Job
                  </button>
                </div>
              </section>

              <section className="categories">
                <div className="section-heading">
                  <h2>Your Employer Account</h2>
                </div>

                <div className="category-grid">
                  <div
                    className="category-card"
                    onClick={goToPostJob}
                  >
                    <div className="category-icon">➕</div>
                    <h3>Post a Job</h3>
                    <p>Create a new job listing</p>
                  </div>

                  <div
                    className="category-card"
                    onClick={goToManageJobs}
                  >
                    <div className="category-icon">💼</div>
                    <h3>Manage Jobs</h3>
                    <p>View and manage your listings</p>
                  </div>

                  <div
                    className="category-card"
                    onClick={goToApplicants}
                  >
                    <div className="category-icon">👥</div>
                    <h3>Applicants</h3>
                    <p>Review candidate applications</p>
                  </div>
                </div>
              </section>
            </>
          )}

          {/* POST A JOB CONTENT */}
          {page === "postjob" && (
            <PostJob />
          )}

          {/* MANAGE JOBS CONTENT */}
          {page === "manageJobs" && (
            <EmployerJobs
              user={currentUser}
              onDashboard={goToEmployerDashboard}
              onPostJob={goToPostJob}
              onApplicants={goToApplicants}
            />
          )}

          {/* APPLICANTS CONTENT */}
          {page === "applicants" && (
            <EmployerDashboard user={currentUser} />
          )}

        </main>
      </div>
    );
  }

  // =====================================================
  // PUBLIC HOMEPAGE - REDESIGNED
  // =====================================================

  return (
    <div className="app public-home">

      {/* TOP NAVIGATION */}
      <header className="public-navbar">
        <h2 className="public-logo">
          PartTime<span>Hub</span>
        </h2>

        <nav className="public-nav-links">
          <a href="#public-home">Home</a>
          <a href="#public-categories">Categories</a>
          <a href="#featured-jobs">Find Jobs</a>
          <a href="#how-it-works">How It Works</a>
        </nav>

        <button
          className="profile-button public-signup"
          onClick={() => setPage("register")}
        >
          Sign Up
        </button>
      </header>

      <main className="main public-home-main">

        {/* HERO SECTION */}
        <section className="public-hero" id="public-home">
          <div className="public-hero-content">

            <span className="public-tag">
              YOUR TIME. YOUR OPPORTUNITY.
            </span>

            <h1>
              Find Work That
              <span> Fits Your Life.</span>
            </h1>

            <p>
              Discover part-time, weekend, temporary and
              one-day jobs that match your skills and schedule.
              Your next opportunity is just a search away.
            </p>

            <div className="public-search-box">
              <Search size={21} />

              <input
                type="text"
                placeholder="Job title, keyword or location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") goToJobs();
                }}
              />

              <button onClick={goToJobs}>
                Search Jobs
                <ArrowRight size={17} />
              </button>
            </div>

            <div className="public-hero-note">
              <span>✓ Flexible schedules</span>
              <span>✓ Part-time opportunities</span>
              <span>✓ Easy applications</span>
            </div>

          </div>

          <div className="public-hero-visual">
            <div className="public-visual-circle">
              <Briefcase size={85} strokeWidth={1.3} />
            </div>

            <div className="public-floating-card card-one">
              <span>💼</span>
              <div>
                <strong>Flexible Jobs</strong>
                <small>Work on your schedule</small>
              </div>
            </div>

            <div className="public-floating-card card-two">
              <span>🎯</span>
              <div>
                <strong>Find Your Match</strong>
                <small>Discover new opportunities</small>
              </div>
            </div>
          </div>
        </section>

        {/* POPULAR CATEGORIES */}
        <section
          className="public-section"
          id="public-categories"
        >
          <div className="public-section-heading">
            <div>
              <span className="public-section-tag">
                EXPLORE OPPORTUNITIES
              </span>

              <h2>Explore Job Categories</h2>

              <p>
                Find the type of work that suits your interests.
              </p>
            </div>
          </div>

          <div className="category-grid public-category-grid">

            <div
              className="category-card public-category-card"
              onClick={() => chooseCategory("sales")}
            >
              <div className="category-icon">🛍️</div>
              <h3>Retail & Sales</h3>
              <p>Explore shop and sales opportunities</p>
              <span>Explore Jobs →</span>
            </div>

            <div
              className="category-card public-category-card"
              onClick={() => chooseCategory("local_services")}
            >
              <div className="category-icon">🚚</div>
              <h3>Delivery & Local Services</h3>
              <p>Discover nearby flexible work</p>
              <span>Explore Jobs →</span>
            </div>

            <div
              className="category-card public-category-card"
              onClick={() => chooseCategory("support")}
            >
              <div className="category-icon">💻</div>
              <h3>Data Entry & Support</h3>
              <p>Find office and support jobs</p>
              <span>Explore Jobs →</span>
            </div>

            <div
              className="category-card public-category-card"
              onClick={() => chooseCategory("teaching")}
            >
              <div className="category-icon">🎓</div>
              <h3>Teaching</h3>
              <p>Discover tutoring opportunities</p>
              <span>Explore Jobs →</span>
            </div>

          </div>
        </section>

        {/* FEATURED JOBS */}
        <section
          className="public-section public-jobs-section"
          id="featured-jobs"
          ref={jobsSectionRef}
        >
          <div className="public-section-heading">
            <div>
              <span className="public-section-tag">
                FIND YOUR NEXT OPPORTUNITY
              </span>

              <h2>Latest Part-Time Jobs</h2>

              <p>
                Explore opportunities posted by employers.
              </p>
            </div>

            <div className="public-job-count">
              {filteredJobs.length} Jobs Found
            </div>
          </div>

          {selectedCategory !== "all" && (
            <button
              className="profile-button public-clear-filter"
              onClick={() => setSelectedCategory("all")}
            >
              Show All Categories
            </button>
          )}

          {loadingJobs && (
            <p className="public-message">Loading jobs...</p>
          )}

          {!loadingJobs && jobsError && (
            <div className="public-message">
              <p>{jobsError}</p>

              <button
                className="profile-button"
                onClick={fetchJobs}
              >
                Try Again
              </button>
            </div>
          )}

          {!loadingJobs && !jobsError && (
            <div className="job-grid public-job-grid">

              {filteredJobs.map((job) => (
                <div
                  className="job-card public-job-card"
                  key={job.id}
                >
                  <div className="job-top">
                    <div className="company-icon">
                      <Briefcase size={24} />
                    </div>

                    <button
                      className="save-button"
                      title="Sign in to save this job"
                      onClick={requireLogin}
                    >
                      <Bookmark size={20} />
                    </button>
                  </div>

                  <span className="job-type">
                    {formatWorkType(job.work_type)}
                  </span>

                  <h3>{job.title}</h3>

                  <p className="company">
                    {job.employer_name || "Employer"}
                  </p>

                  <div className="job-info">
                    <span>
                      <MapPin size={15} />
                      {job.location || "Location not specified"}
                    </span>

                    <span>
                      <Clock size={15} />
                      {job.working_hours || "Flexible hours"}
                    </span>
                  </div>

                  <div className="job-footer">
                    <strong>{formatSalary(job)}</strong>

                    <button
                      onClick={() => setSelectedJob(job)}
                    >
                      View Job
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              ))}

              {filteredJobs.length === 0 && (
                <div className="public-empty-jobs">
                  <Briefcase size={38} />

                  <h3>No Jobs Found</h3>

                  <p>
                    Try another keyword or category to find
                    available opportunities.
                  </p>

                  <button
                    className="profile-button"
                    onClick={() => {
                      setSearch("");
                      setSelectedCategory("all");
                    }}
                  >
                    Clear Search
                  </button>
                </div>
              )}

            </div>
          )}
        </section>

        {/* HOW IT WORKS */}
        <section
          className="public-how-section"
          id="how-it-works"
        >
          <div className="public-section-heading centered">
            <div>
              <span className="public-section-tag">
                SIMPLE AND EASY
              </span>

              <h2>How PartTimeHub Works</h2>

              <p>
                Start finding flexible work in three simple steps.
              </p>
            </div>
          </div>

          <div className="public-steps-grid">

            <div className="public-step">
              <div className="public-step-icon">👤</div>
              <span>01</span>
              <h3>Create Your Account</h3>
              <p>
                Sign up and create your job seeker profile.
              </p>
            </div>

            <div className="public-step">
              <div className="public-step-icon">🔎</div>
              <span>02</span>
              <h3>Find Suitable Jobs</h3>
              <p>
                Search opportunities that match your skills
                and availability.
              </p>
            </div>

            <div className="public-step">
              <div className="public-step-icon">🚀</div>
              <span>03</span>
              <h3>Apply for Jobs</h3>
              <p>
                Submit your application and connect with employers.
              </p>
            </div>

          </div>
        </section>

        {/* WHY CHOOSE US */}
        <section className="public-why-section">
          <div className="public-why-content">
            <span className="public-section-tag">
              WHY PARTTIMEHUB?
            </span>

            <h2>
              Work Flexibly.
              <span> Live Freely.</span>
            </h2>

            <p>
              Everyone deserves opportunities that fit their
              lifestyle. PartTimeHub helps job seekers discover
              flexible work without committing to a full-time schedule.
            </p>

            <div className="public-benefits">

              <div>
                <span>✓</span>
                One-day and short-duration jobs
              </div>

              <div>
                <span>✓</span>
                Weekend and part-time opportunities
              </div>

              <div>
                <span>✓</span>
                Remote and in-person work
              </div>

              <div>
                <span>✓</span>
                Flexible working schedules
              </div>

            </div>

            <button
              className="profile-button public-browse-button"
              onClick={goToJobs}
            >
              Browse Jobs
              <ArrowRight size={17} />
            </button>
          </div>

          <div className="public-why-visual">
            <div className="public-why-icon">
              <Clock size={65} />
            </div>

            <h3>Your Time Matters</h3>

            <p>
              Find opportunities that work around your life.
            </p>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="public-footer">
          <div className="public-footer-content">

            <div>
              <h2 className="public-logo">
                PartTime<span>Hub</span>
              </h2>

              <p>
                Flexible opportunities for a flexible life.
              </p>
            </div>

            <div className="public-footer-links">
              <a href="#public-home">Home</a>
              <a href="#public-categories">Categories</a>
              <a href="#featured-jobs">Find Jobs</a>
              <a href="#how-it-works">How It Works</a>
            </div>

          </div>

          <div className="public-footer-bottom">
            © 2026 PartTimeHub. Find opportunities that fit your life.
          </div>
        </footer>

      </main>

      {/* Job Details Modal */}
      {selectedJob && (
        <div style={modalOverlayStyle}>
          <div style={modalStyle}>
            <button
              onClick={() => setSelectedJob(null)}
              style={closeButtonStyle}
              aria-label="Close job details"
            >
              <X size={22} />
            </button>

            <span className="job-type">
              {formatWorkType(selectedJob.work_type)}
            </span>

            <h2>{selectedJob.title}</h2>

            <p className="company">
              {selectedJob.employer_name || "Employer"}
            </p>

            <hr />

            <p>
              <strong>Location:</strong>{" "}
              {selectedJob.location || "Not specified"}
            </p>

            <p>
              <strong>Salary:</strong>{" "}
              {formatSalary(selectedJob)}
            </p>

            <p>
              <strong>Working hours:</strong>{" "}
              {selectedJob.working_hours || "Not specified"}
            </p>

            <p>
              <strong>Working days:</strong>{" "}
              {selectedJob.working_days || "Not specified"}
            </p>

            <p>
              <strong>Work mode:</strong>{" "}
              {formatWorkMode(selectedJob.work_mode)}
            </p>

            <p>
              <strong>Category:</strong>{" "}
              {selectedJob.job_category || "Not specified"}
            </p>

            <p>
              <strong>Interview required:</strong>{" "}
              {Number(selectedJob.interview_required) === 1
                ? "Yes"
                : "No"}
            </p>

            <p>
              <strong>Resume required:</strong>{" "}
              {Number(selectedJob.resume_required) === 1
                ? "Yes"
                : "No"}
            </p>

            <h3>Job Description</h3>

            <p style={{ whiteSpace: "pre-wrap" }}>
              {selectedJob.description || "No description provided."}
            </p>

            <button
              className="profile-button"
              style={{ marginTop: "15px" }}
              onClick={() => {
                setSelectedJob(null);
                setPage("login");
              }}
            >
              Sign In to Apply
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

// Employer profile styles
const employerProfileStyle = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  fontWeight: "600",
  color: "#332b45"
};

const employerAvatarStyle = {
  width: "40px",
  height: "40px",
  borderRadius: "50%",
  background: "#8052d6",
  color: "#ffffff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "17px",
  fontWeight: "700"
};

const modalOverlayStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(0, 0, 0, 0.55)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  padding: "20px",
  zIndex: 1000
};

const modalStyle = {
  position: "relative",
  background: "#ffffff",
  width: "100%",
  maxWidth: "650px",
  maxHeight: "85vh",
  overflowY: "auto",
  padding: "30px",
  borderRadius: "12px",
  boxShadow: "0 10px 35px rgba(0,0,0,0.2)"
};

const closeButtonStyle = {
  position: "absolute",
  top: "15px",
  right: "15px",
  border: "none",
  background: "transparent",
  cursor: "pointer"
};

export default App;

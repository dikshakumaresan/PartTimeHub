
import React, { useEffect, useState } from "react";
import "./JobSeekerDashboard.css";

import {
  Search, MapPin, Clock, Briefcase, Bookmark, ArrowRight,
  LayoutDashboard, ClipboardList, UserRound, Settings,
  SlidersHorizontal, Laptop, Building2, CalendarDays,
  Menu, X, RefreshCw, Sparkles, Users, Copy, LogOut,
  Lock, Bell, Shield
} from "lucide-react";

function JobSeekerDashboard({ user, onLogout }) {
  const API = "https://parttimehub-backend.onrender.com/api";

  const [jobs, setJobs] = useState([]);
  const [savedJobDetails, setSavedJobDetails] = useState([]);
  const [applications, setApplications] = useState([]);
  const [recommendedJobs, setRecommendedJobs] = useState([]);
  const [recommendedLoading, setRecommendedLoading] = useState(false); 
  const [recommendedMessage, setRecommendedMessage] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [workMode, setWorkMode] = useState("all");
  const [urgentType, setUrgentType] = useState("all");

  const [loading, setLoading] = useState(true);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [applicationsMessage, setApplicationsMessage] = useState("");
  const [message, setMessage] = useState("");

  const [savedJobs, setSavedJobs] = useState([]);
  const [activeTab, setActiveTab] = useState("find-jobs");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [savingJobId, setSavingJobId] = useState(null);

  const [applicationFormVisible, setApplicationFormVisible] = useState(false);
  const [applicantLocation, setApplicantLocation] = useState("");
  const [skills, setSkills] = useState("");
  const [availability, setAvailability] = useState("");
  const [applicationMessage, setApplicationMessage] = useState("");
  const [submittingApplication, setSubmittingApplication] = useState(false);
  const [appliedJobs, setAppliedJobs] = useState([]);

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    skills: "",
    availability: "",
    preferred_location: "",
    available_days: "",
    available_hours: "",
    preferred_salary_min: "",
    preferred_salary_max: "",
    preferred_salary_type: "",
    replacement_available: false
  });

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState(false);

  // GROUP APPLICATION STATES
  const [groups, setGroups] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [groupsMessage, setGroupsMessage] = useState("");
  const [groupName, setGroupName] = useState("");
  const [groupJobId, setGroupJobId] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [groupActionLoading, setGroupActionLoading] = useState(false);

  // SETTINGS STATES
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState("");
  const [settingsError, setSettingsError] = useState(false);

  const [notificationSettings, setNotificationSettings] = useState({
    job_alerts_enabled: true,
    application_updates_enabled: true
  });

  const [privacySettings, setPrivacySettings] = useState({
    profile_visible_to_employers: true
  });

  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: ""
  });

  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);

  // FETCH SETTINGS
  const fetchSettings = async () => {
    setSettingsLoading(true);
    setSettingsMessage("");
    setSettingsError(false);

    try {
      const [notificationResponse, privacyResponse] = await Promise.all([
        fetch(`${API}/settings/notification-preferences.php`, {
          method: "GET",
          credentials: "include"
        }),
        fetch(`${API}/settings/privacy-settings.php`, {
          method: "GET",
          credentials: "include"
        })
      ]);

      const notificationResult = await notificationResponse.json();
      const privacyResult = await privacyResponse.json();

      if (
        !notificationResponse.ok ||
        !notificationResult.success ||
        !privacyResponse.ok ||
        !privacyResult.success
      ) {
        throw new Error(
          notificationResult.message ||
          privacyResult.message ||
          "Unable to load settings."
        );
      }

      setNotificationSettings({
        job_alerts_enabled:
          Number(notificationResult.job_alerts_enabled) === 1 ||
          notificationResult.job_alerts_enabled === true,

        application_updates_enabled:
          Number(notificationResult.application_updates_enabled) === 1 ||
          notificationResult.application_updates_enabled === true
      });

      setPrivacySettings({
        profile_visible_to_employers:
          Number(privacyResult.profile_visible_to_employers) === 1 ||
          privacyResult.profile_visible_to_employers === true
      });

    } catch (error) {
      console.error("Fetch settings error:", error);
      setSettingsError(true);
      setSettingsMessage(error.message || "Unable to load settings.");
    } finally {
      setSettingsLoading(false);
    }
  };

  // SAVE NOTIFICATION PREFERENCES
  const handleNotificationChange = async (field, value) => {
    const previousSettings = { ...notificationSettings };

    const updatedSettings = {
      ...notificationSettings,
      [field]: value
    };

    setNotificationSettings(updatedSettings);
    setSettingsSaving(true);
    setSettingsMessage("");
    setSettingsError(false);

    try {
      const response = await fetch(
        `${API}/settings/notification-preferences.php`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(updatedSettings)
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save preferences.");
      }

      setSettingsMessage("Notification preferences saved successfully!");
    } catch (error) {
      console.error("Notification settings error:", error);

      setNotificationSettings(previousSettings);

      setSettingsError(true);
      setSettingsMessage(error.message || "Unable to save preferences.");
    } finally {
      setSettingsSaving(false);
    }
  };

  // SAVE PRIVACY SETTINGS
  const handlePrivacyChange = async (value) => {
    const previousValue =
      privacySettings.profile_visible_to_employers;

    setPrivacySettings({
      profile_visible_to_employers: value
    });

    setSettingsSaving(true);
    setSettingsMessage("");
    setSettingsError(false);

    try {
      const response = await fetch(
        `${API}/settings/privacy-settings.php`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            profile_visible_to_employers: value
          })
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save privacy settings.");
      }

      setSettingsMessage("Privacy settings saved successfully!");
    } catch (error) {
      console.error("Privacy settings error:", error);

      setPrivacySettings({
        profile_visible_to_employers: previousValue
      });

      setSettingsError(true);
      setSettingsMessage(error.message || "Unable to save privacy settings.");
    } finally {
      setSettingsSaving(false);
    }
  };

  // CHANGE PASSWORD
  const handleChangePassword = async (e) => {
    e.preventDefault();

    setPasswordMessage("");
    setPasswordError(false);

    if (
      !passwordForm.current_password ||
      !passwordForm.new_password ||
      !passwordForm.confirm_password
    ) {
      setPasswordError(true);
      setPasswordMessage("Please fill in all password fields.");
      return;
    }

    if (passwordForm.new_password.length < 8) {
      setPasswordError(true);
      setPasswordMessage("New password must contain at least 8 characters.");
      return;
    }

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError(true);
      setPasswordMessage("New password and confirmation do not match.");
      return;
    }

    setPasswordSaving(true);

    try {
      const response = await fetch(`${API}/settings/change-password.php`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(passwordForm)
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to change password.");
      }

      setPasswordForm({
        current_password: "",
        new_password: "",
        confirm_password: ""
      });

      setPasswordError(false);
      setPasswordMessage("Your password has been changed successfully!");
    } catch (error) {
      console.error("Change password error:", error);
      setPasswordError(true);
      setPasswordMessage(error.message || "Unable to change password.");
    } finally {
      setPasswordSaving(false);
    }
  };

  
  const fetchJobs = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API}/jobs/list.php`);
      const result = await response.json();

      if (response.ok && result.success) {
        setJobs(Array.isArray(result.jobs) ? result.jobs : []);
        setMessage("");
      } else {
        setMessage(result.message || "Unable to load jobs.");
      }
    } catch (error) {
      console.error("Fetch jobs error:", error);
      setMessage("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // FETCH RECOMMENDED JOBS
  const fetchRecommendedJobs = async () => {
    setRecommendedLoading(true);
    setRecommendedMessage("");

    try {
      const response = await fetch(`${API}/jobs/recommended.php`, {
        method: "GET",
        credentials: "include"
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setRecommendedJobs(
          Array.isArray(result.jobs) ? result.jobs : []
        );
      } else {
        setRecommendedMessage(
          result.message || "Unable to load recommended jobs."
        );
      }
    } catch (error) {
      console.error("Recommended jobs error:", error);
      setRecommendedMessage(
        "Unable to connect to the server. Please try again."
      );
    } finally {
      setRecommendedLoading(false);
    }
  };

  // FETCH APPLICATIONS
  const fetchApplications = async () => {
    setApplicationsLoading(true);
    setApplicationsMessage("");

    try {
      const response = await fetch(`${API}/applications/list.php`, {
        method: "GET",
        credentials: "include"
      });

      const result = await response.json();

      if (response.ok && result.success) {
        const applicationList = Array.isArray(result.applications)
          ? result.applications
          : [];

        setApplications(applicationList);

        setAppliedJobs(
          applicationList.map((app) => String(app.job_id))
        );
      } else {
        setApplicationsMessage(
          result.message || "Unable to load your applications."
        );
      }
    } catch (error) {
      console.error("Fetch applications error:", error);
      setApplicationsMessage(
        "Unable to connect to the server. Please try again."
      );
    } finally {
      setApplicationsLoading(false);
    }
  };

  // FETCH SAVED JOBS
  const fetchSavedJobs = async () => {
    try {
      const response = await fetch(`${API}/saved-jobs/list.php`, {
        method: "GET",
        credentials: "include"
      });

      const result = await response.json();

      if (response.ok && result.success) {
        const savedList = Array.isArray(result.jobs)
          ? result.jobs
          : [];

        setSavedJobDetails(savedList);

        setSavedJobs(
          savedList.map((job) => String(job.id))
        );
      } else {
        console.error("Fetch saved jobs error:", result.message);
      }
    } catch (error) {
      console.error("Fetch saved jobs error:", error);
    }
  };


  
  

 

  // LOAD PROFILE INCLUDING REPLACEMENT AVAILABILITY
  const fetchProfile = async () => {
    setProfileLoading(true);
    setProfileMessage("");
    setProfileError(false);

    try {
      const response = await fetch(`${API}/profile/profile.php`, {
        method: "GET",
        credentials: "include"
      });
      const result = await response.json();

      if (response.ok && result.success) {
        const p = result.profile;

        setProfile({
          name: p.name || "",
          email: p.email || "",
          phone: p.phone || "",
          location: p.location || "",
          skills: p.skills || "",
          availability: p.availability || "",
          preferred_location: p.preferred_location || "",
          available_days: p.available_days || "",
          available_hours: p.available_hours || "",
          preferred_salary_min: p.preferred_salary_min ?? "",
          preferred_salary_max: p.preferred_salary_max ?? "",
          preferred_salary_type: p.preferred_salary_type || "",
          replacement_available: Boolean(Number(p.replacement_available))
        });
      } else {
        setProfileError(true);
        setProfileMessage(result.message || "Unable to load profile.");
      }
    } catch (error) {
      console.error("Fetch profile error:", error);
      setProfileError(true);
      setProfileMessage("Unable to connect to the server.");
    } finally {
      setProfileLoading(false);
    }
  };

  // LOAD GROUPS
  const fetchGroups = async () => {
    setGroupsLoading(true);
    setGroupsMessage("");

    try {
      const response = await fetch(`${API}/group-applications/list.php`, {
        method: "GET",
        credentials: "include"
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setGroups(Array.isArray(result.groups) ? result.groups : []);
      } else {
        setGroupsMessage(result.message || "Unable to load your groups.");
      }
    } catch (error) {
      console.error("Fetch groups error:", error);
      setGroupsMessage("Unable to connect to the server.");
    } finally {
      setGroupsLoading(false);
    }
  };

  // CREATE GROUP
  const handleCreateGroup = async (e) => {
    e.preventDefault();

    if (!groupJobId || !groupName.trim()) {
      setGroupsMessage("Please select a job and enter a group name.");
      return;
    }

    setGroupActionLoading(true);
    setGroupsMessage("");

    try {
      const response = await fetch(`${API}/group-applications/create.php`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          job_id: Number(groupJobId),
          group_name: groupName.trim()
        })
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setGroupsMessage(
          `Group created successfully! Your invite code is ${result.group.invite_code}`
        );
        setGroupName("");
        setGroupJobId("");
        await fetchGroups();
      } else {
        setGroupsMessage(result.message || "Unable to create group.");
      }
    } catch (error) {
      console.error("Create group error:", error);
      setGroupsMessage("Unable to connect to the server.");
    } finally {
      setGroupActionLoading(false);
    }
  };

  // JOIN GROUP
  const handleJoinGroup = async (e) => {
    e.preventDefault();

    if (!inviteCode.trim()) {
      setGroupsMessage("Please enter an invite code.");
      return;
    }

    setGroupActionLoading(true);
    setGroupsMessage("");

    try {
      const response = await fetch(`${API}/group-applications/join.php`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          invite_code: inviteCode.trim().toUpperCase()
        })
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setGroupsMessage(result.message || "You joined the group successfully!");
        setInviteCode("");
        await fetchGroups();
      } else {
        setGroupsMessage(result.message || "Unable to join group.");
      }
    } catch (error) {
      console.error("Join group error:", error);
      setGroupsMessage("Unable to connect to the server.");
    } finally {
      setGroupActionLoading(false);
    }
  };

  // COPY INVITE CODE
  const copyInviteCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setGroupsMessage("Invite code copied successfully!");
    } catch (error) {
      setGroupsMessage("Unable to copy. Please copy the invite code manually.");
    }
  };

  // SAVE PROFILE INCLUDING REPLACEMENT AVAILABILITY
  const handleSaveProfile = async (e) => {
    e.preventDefault();

    if (!profile.name.trim()) {
      setProfileError(true);
      setProfileMessage("Name is required.");
      return;
    }

    const minSalary = profile.preferred_salary_min === ""
      ? null : Number(profile.preferred_salary_min);

    const maxSalary = profile.preferred_salary_max === ""
      ? null : Number(profile.preferred_salary_max);

    if (minSalary !== null && (!Number.isFinite(minSalary) || minSalary < 0)) {
      setProfileError(true);
      setProfileMessage("Enter a valid minimum salary.");
      return;
    }

    if (maxSalary !== null && (!Number.isFinite(maxSalary) || maxSalary < 0)) {
      setProfileError(true);
      setProfileMessage("Enter a valid maximum salary.");
      return;
    }

    if (minSalary !== null && maxSalary !== null && maxSalary < minSalary) {
      setProfileError(true);
      setProfileMessage("Maximum salary must be greater than or equal to minimum salary.");
      return;
    }

    setProfileSaving(true);
    setProfileMessage("");
    setProfileError(false);

    try {
      const response = await fetch(`${API}/profile/profile.php`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          phone: profile.phone,
          location: profile.location,
          skills: profile.skills,
          availability: profile.availability,
          preferred_location: profile.preferred_location,
          available_days: profile.available_days,
          available_hours: profile.available_hours,
          preferred_salary_min: profile.preferred_salary_min,
          preferred_salary_max: profile.preferred_salary_max,
          preferred_salary_type: profile.preferred_salary_type,
          replacement_available: profile.replacement_available
        })
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setProfileMessage("Profile updated successfully!");
        setProfileError(false);
        (async () => {
          setRecommendedLoading(true);
          setRecommendedMessage("");

          try {
            const response = await fetch(
              `${API}/jobs/recommended.php`,
              {
                method: "GET",
                credentials: "include"
              }
            );

            const result = await response.json();

            if (response.ok && result.success) {
              setRecommendedJobs(
                Array.isArray(result.jobs) ? result.jobs : []
              );
            } else {
              setRecommendedMessage(
                result.message || "Unable to load recommended jobs."
              );
            }
          } catch (error) {
            console.error("Recommended jobs error:", error);
            setRecommendedMessage(
              "Unable to connect to the server. Please try again."
            );
          } finally {
            setRecommendedLoading(false);
          }
        })();
      } else {
        setProfileMessage(result.message || "Unable to update profile.");
        setProfileError(true);
      }
    } catch (error) {
      console.error("Update profile error:", error);
      setProfileMessage("Unable to connect to the server.");
      setProfileError(true);
    } finally {
      setProfileSaving(false);
    }
  };

  useEffect(() => {
    fetchJobs();
    fetchApplications();
    fetchSavedJobs();
    (async () => {
      setRecommendedLoading(true);
      setRecommendedMessage("");

      try {
        const response = await fetch(
          `${API}/jobs/recommended.php`,
          {
            method: "GET",
            credentials: "include"
          }
        );

        const result = await response.json();

        if (response.ok && result.success) {
          setRecommendedJobs(
            Array.isArray(result.jobs) ? result.jobs : []
          );
        } else {
          setRecommendedMessage(
            result.message || "Unable to load recommended jobs."
          );
        }
      } catch (error) {
        console.error("Recommended jobs error:", error);
        setRecommendedMessage(
          "Unable to connect to the server. Please try again."
        );
      } finally {
        setRecommendedLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (activeTab === "my-applications") fetchApplications();
    if (activeTab === "saved-jobs") fetchSavedJobs();
    if (activeTab === "my-profile") fetchProfile();
    if (activeTab === "group-applications") fetchGroups();
    if (activeTab === "settings") fetchSettings();
  }, [activeTab]);

  const toggleSave = async (jobId) => {
  const id = String(jobId);
  const isSaved = savedJobs.includes(id);

  if (savingJobId !== null) return;

  setSavingJobId(id);
  setMessage("");

  try {
    const response = await fetch(
      `${API}/saved-jobs/${isSaved ? "remove.php" : "save.php"}`,
      {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          job_id: jobId
        })
      }
    );

    const result = await response.json();

    if (response.ok && result.success) {
      await fetchSavedJobs();
    } else {
      setMessage(
        result.message || "Unable to update saved jobs."
      );
    }
  } catch (error) {
    console.error("Save job error:", error);

    setMessage(
      "Unable to connect to the server. Please try again."
    );
  } finally {
    setSavingJobId(null);
  }
};

  const openJobDetails = (job) => {
    setSelectedJob(job);
    setApplicationFormVisible(false);
    setApplicationMessage("");
    setApplicantLocation("");
    setSkills("");
    setAvailability("");
  };

  const closeJobDetails = () => {
    setSelectedJob(null);
    setApplicationFormVisible(false);
    setApplicationMessage("");
  };

  const handleApply = async (e) => {
    e.preventDefault();
    if (!selectedJob) return;

    const jobId = String(selectedJob.id);

    if (appliedJobs.includes(jobId)) {
      setApplicationMessage("You have already applied for this job.");
      return;
    }

    if (!applicantLocation.trim() || !skills.trim() || !availability.trim()) {
      setApplicationMessage("Please fill in all the application fields.");
      return;
    }

    setSubmittingApplication(true);
    setApplicationMessage("");

    try {
      const response = await fetch(`${API}/applications/create.php`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job_id: selectedJob.id,
          location: applicantLocation,
          skills,
          availability
        })
      });
      const result = await response.json();

      if (response.ok && result.success) {
        setAppliedJobs((previous) =>
          previous.includes(jobId) ? previous : [...previous, jobId]
        );
        setApplicationFormVisible(false);
        setApplicationMessage(result.message || "Your application has been submitted successfully!");
        fetchApplications();
      } else if (response.status === 409) {
        setAppliedJobs((previous) =>
          previous.includes(jobId) ? previous : [...previous, jobId]
        );
        setApplicationFormVisible(false);
        setApplicationMessage("You have already applied for this job.");
      } else {
        setApplicationMessage(result.message || "Unable to submit your application.");
      }
    } catch (error) {
      console.error("Application error:", error);
      setApplicationMessage("Unable to connect to the server. Please try again.");
    } finally {
      setSubmittingApplication(false);
    }
  };

  const jobList =
  activeTab === "saved-jobs" ? savedJobDetails : jobs;

const filteredJobs = jobList.filter((job) => {
  const matchesSearch = [
    job.title,
    job.location,
    job.job_category,
    job.employer_name
  ].some((value) =>
    String(value || "").toLowerCase().includes(search.toLowerCase())
  );

  const matchesCategory =
    category === "all" || job.job_category === category;

  const matchesWorkMode =
    workMode === "all" || job.work_mode === workMode;

  const urgentTypes = ["one_day", "weekend", "temporary", "part_time"];

  const matchesUrgent =
    activeTab !== "urgent-jobs" ||
    (urgentTypes.includes(job.work_type) &&
      (urgentType === "all" || job.work_type === urgentType));

  const matchesRecurring =
    activeTab !== "recurring-jobs" || job.work_type === "recurring";

  return (
    matchesSearch &&
    matchesCategory &&
    matchesWorkMode &&
    matchesUrgent &&
    matchesRecurring
  );
});

  const formatText = (value) =>
    String(value || "").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

  const formatSalary = (salary) => {
    if (!salary || Number(salary) <= 0) return "Not specified";
    return `₹${Number(salary).toLocaleString("en-IN")}`;
  };

  const formatSalaryWithType = (salary, salaryType) => {
    const amount = formatSalary(salary);
    return amount === "Not specified"
      ? amount
      : `${amount}${salaryType ? ` / ${salaryType}` : ""}`;
  };

  const formatDate = (date) => {
    if (!date) return "Not available";
    const parsedDate = new Date(date.replace(" ", "T"));
    if (Number.isNaN(parsedDate.getTime())) return date;

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric", month: "short", year: "numeric"
    });
  };

  const openTab = (tab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
    setSearch("");
    setCategory("all");
    setWorkMode("all");
    setUrgentType("all");
    setGroupsMessage("");
    setSettingsMessage("");
    setPasswordMessage("");
  };

  const getStatusClass = (status) => {
    const value = String(status || "").toLowerCase();
    if (value === "accepted") return "accepted";
    if (value === "rejected") return "rejected";
    return "pending";
  };

  const pageTitle = {
    "find-jobs": "Find Jobs",
    "urgent-jobs": "Urgent Jobs",
    "recurring-jobs": "Recurring Jobs",
    "saved-jobs": "Saved Jobs",
    "my-applications": "My Applications",
    "my-profile": "My Profile",
    "group-applications": "Group Applications",
    "settings": "Settings"
  }[activeTab] || "Find Jobs";

  return (
    <div className="pt-dashboard">
      {sidebarOpen && (
        <div className="pt-sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`pt-sidebar ${sidebarOpen ? "pt-sidebar-open" : ""}`}>
        <div className="pt-brand">
          <div className="pt-brand-icon"><Briefcase size={23} /></div>
          <span>PartTime<span>Hub</span></span>
          <button className="pt-mobile-close" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
            <X size={21} />
          </button>
        </div>

        <div className="pt-sidebar-label">MENU</div>

        <nav className="pt-nav">
          <button className={activeTab === "find-jobs" ? "active" : ""} onClick={() => openTab("find-jobs")}>
            <LayoutDashboard size={19} /><span>Find Jobs</span>
          </button>

          <button className={activeTab === "urgent-jobs" ? "active" : ""} onClick={() => openTab("urgent-jobs")}>
            <Clock size={19} /><span>Urgent Jobs</span>
          </button>

          <button className={activeTab === "recurring-jobs" ? "active" : ""} onClick={() => openTab("recurring-jobs")}>
            <CalendarDays size={19} /><span>Recurring Jobs</span>
          </button>

          <button className={activeTab === "saved-jobs" ? "active" : ""} onClick={() => openTab("saved-jobs")}>
            <Bookmark size={19} /><span>Saved Jobs</span>
            <span className="pt-nav-count">{savedJobs.length}</span>
          </button>

          <button className={activeTab === "my-applications" ? "active" : ""} onClick={() => openTab("my-applications")}>
            <ClipboardList size={19} /><span>My Applications</span>
            <span className="pt-nav-count">{applications.length}</span>
          </button>

          <button className={activeTab === "group-applications" ? "active" : ""} onClick={() => openTab("group-applications")}>
            <Users size={19} /><span>Group Applications</span>
            <span className="pt-nav-count">{groups.length}</span>
          </button>
        </nav>

        <div className="pt-sidebar-bottom">
          <div className="pt-sidebar-label">ACCOUNT</div>

          <button className={`pt-account-link ${activeTab === "my-profile" ? "active" : ""}`} onClick={() => openTab("my-profile")}>
            <UserRound size={19} /><span>My Profile</span>
          </button>

          <button
            className={`pt-account-link ${activeTab === "settings" ? "active" : ""}`}
            onClick={() => openTab("settings")}
          >
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <div className="pt-sidebar-help">
            <div className="pt-help-icon">?</div>
            <strong>Need help?</strong>
            <p>We're here to help you find the right job.</p>
            <a href="mailto:support@parttimehub.com">Contact support</a>
          </div>
        </div>
      </aside>

      <main className="pt-main">
        <header className="pt-topbar">
          <div className="pt-topbar-left">
            <button className="pt-menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <Menu size={23} />
            </button>
            <div>
              <span className="pt-breadcrumb">Workspace /</span>
              <strong>{pageTitle}</strong>
            </div>
          </div>

          <div className="pt-topbar-right">
            <div className="pt-user-info">
              <div className="pt-user-avatar">
                {(profile.name || user?.name || "J").charAt(0).toUpperCase()}
              </div>
              <div>
                <strong>{profile.name || user?.name || "Job Seeker"}</strong>
                <span>Job Seeker</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 16px",
                marginLeft: "18px",
                border: "1px solid #e5dcfa",
                borderRadius: "8px",
                background: "#f5f0ff",
                color: "#7545c8",
                fontWeight: "600",
                cursor: "pointer"
              }}
            >
              <LogOut size={17} />
              Logout
            </button>
          </div>
        </header>

        <div className="pt-content">

          {/* GROUP APPLICATIONS PAGE */}
          {activeTab === "group-applications" ? (
            <section className="pt-listings">
              <div className="pt-listings-heading">
                <div>
                  <h2>Group Applications</h2>
                  <p>Create a team with friends or join an existing team using an invite code.</p>
                </div>
                <button
                  type="button"
                  className="pt-refresh-button"
                  onClick={fetchGroups}
                  disabled={groupsLoading}
                >
                  <RefreshCw size={16} className={groupsLoading ? "pt-refreshing" : ""} />
                  Refresh
                </button>
              </div>

              <div style={groupGridStyle}>
                <div style={groupPanelStyle}>
                  <div style={groupIconStyle}><Users size={25} /></div>
                  <h3>Create a Group</h3>
                  <p style={groupDescriptionStyle}>
                    Choose a job and create a team. Share the invite code with your friends.
                  </p>

                  <form onSubmit={handleCreateGroup}>
                    <label style={groupLabelStyle}>Select Job</label>
                    <select
                      value={groupJobId}
                      onChange={(e) => setGroupJobId(e.target.value)}
                      required
                      style={groupInputStyle}
                    >
                      <option value="">Choose an available job</option>
                      {jobs.map((job) => (
                        <option key={job.id} value={job.id}>
                          {job.title} - {job.location}
                        </option>
                      ))}
                    </select>

                    <label style={groupLabelStyle}>Group Name</label>
                    <input
                      type="text"
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      placeholder="Example: Weekend Team"
                      maxLength={100}
                      required
                      style={groupInputStyle}
                    />

                    <button
                      type="submit"
                      className="pt-modal-done"
                      disabled={groupActionLoading}
                      style={{ width: "100%", marginTop: "18px" }}
                    >
                      {groupActionLoading ? "Creating..." : "Create Group"}
                    </button>
                  </form>
                </div>

                <div style={groupPanelStyle}>
                  <div style={groupIconStyle}><Users size={25} /></div>
                  <h3>Join a Group</h3>
                  <p style={groupDescriptionStyle}>
                    Already have an invite code? Enter it below to join your friend's team.
                  </p>

                  <form onSubmit={handleJoinGroup}>
                    <label style={groupLabelStyle}>Group Invite Code</label>
                    <input
                      type="text"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                      placeholder="Enter invite code"
                      maxLength={20}
                      required
                      style={groupInputStyle}
                    />

                    <button
                      type="submit"
                      className="pt-modal-done"
                      disabled={groupActionLoading}
                      style={{ width: "100%", marginTop: "18px" }}
                    >
                      {groupActionLoading ? "Joining..." : "Join Group"}
                    </button>
                  </form>
                </div>
              </div>

              {groupsMessage && (
                <div style={groupMessageStyle}>
                  {groupsMessage}
                </div>
              )}

              <div style={{ marginTop: "35px" }}>
                <div className="pt-listings-heading">
                  <div>
                    <h2>My Groups</h2>
                    <p>Groups you have created or joined.</p>
                  </div>
                  <span className="pt-results-count">
                    {groups.length} {groups.length === 1 ? "group" : "groups"}
                  </span>
                </div>

                {groupsLoading ? (
                  <div className="pt-empty-state">
                    <div className="pt-loading-spinner" />
                    <p>Loading your groups...</p>
                  </div>
                ) : groupsMessage && groups.length === 0 ? (
                  <div className="pt-empty-state">
                    <p>{groupsMessage}</p>
                    <button type="button" className="pt-refresh-button" onClick={fetchGroups}>
                      Try Again
                    </button>
                  </div>
                ) : groups.length === 0 ? (
                  <div className="pt-empty-state">
                    <div className="pt-empty-icon"><Users size={30} /></div>
                    <h3>You haven't joined any groups yet</h3>
                    <p>Create a group for a job or ask a friend to share their invite code.</p>
                  </div>
                ) : (
                  <div style={groupListStyle}>
                    {groups.map((group) => (
                      <article key={group.group_id} style={groupCardStyle}>
                        <div style={groupCardHeaderStyle}>
                          <div>
                            <span className="pt-job-category">
                              {formatText(group.work_type)}
                            </span>
                            <h3 style={{ margin: "8px 0" }}>{group.group_name}</h3>
                            <p style={{ color: "#777", margin: 0 }}>{group.job_title}</p>
                          </div>
                          <span style={groupStatusStyle}>
                            {formatText(group.group_status)}
                          </span>
                        </div>

                        <div className="pt-job-meta" style={{ marginTop: "18px" }}>
                          <span><MapPin size={15} />{group.job_location || "Location not specified"}</span>
                          <span><Users size={15} />{group.member_count} members</span>
                          <span><Briefcase size={15} />{formatSalaryWithType(group.salary, group.salary_type)}</span>
                        </div>

                        <div style={groupInviteStyle}>
                          <div>
                            <small style={{ color: "#777", display: "block", marginBottom: "5px" }}>
                              Group Invite Code
                            </small>
                            <strong style={{ letterSpacing: "2px" }}>
                              {group.invite_code}
                            </strong>
                          </div>
                          <button
                            type="button"
                            className="pt-refresh-button"
                            onClick={() => copyInviteCode(group.invite_code)}
                          >
                            <Copy size={15} /> Copy
                          </button>
                        </div>

                        <div style={groupFooterStyle}>
                          {Number(group.is_leader) === 1
                            ? "You created this group"
                            : "You joined this group"}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>

          ) : activeTab === "my-profile" ? (
            <section className="pt-listings">
              <div className="pt-listings-heading">
                <div>
                  <h2>My Profile</h2>
                  <p>Manage your personal information and job preferences.</p>
                </div>
                <button type="button" className="pt-refresh-button" onClick={fetchProfile} disabled={profileLoading}>
                  <RefreshCw size={16} className={profileLoading ? "pt-refreshing" : ""} /> Refresh
                </button>
              </div>

              {profileLoading ? (
                <div className="pt-empty-state"><div className="pt-loading-spinner" /><p>Loading your profile...</p></div>
              ) : profileError && !profile.name ? (
                <div className="pt-empty-state">
                  <p>{profileMessage}</p>
                  <button type="button" className="pt-modal-done" onClick={fetchProfile}>Try Again</button>
                </div>
              ) : (
                <form onSubmit={handleSaveProfile} style={profileFormStyle}>
                  <div style={{ marginBottom: "24px" }}>
                    <div style={profileAvatarStyle}>{(profile.name || "J").charAt(0).toUpperCase()}</div>
                    <h3>Personal Information</h3>
                    <p style={{ color: "#777" }}>Keep your details updated to help employers understand your profile.</p>
                  </div>

                  <div className="pt-profile-fields" style={profileGridStyle}>
                    <div>
                      <label htmlFor="profile-name">Full Name *</label>
                      <input id="profile-name" type="text" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} maxLength={100} required style={profileInputStyle} />
                    </div>
                    <div>
                      <label htmlFor="profile-email">Email Address</label>
                      <input id="profile-email" type="email" value={profile.email} readOnly style={{ ...profileInputStyle, background: "#f5f5f7", cursor: "not-allowed" }} />
                      <small style={{ color: "#888" }}>Email cannot be changed here.</small>
                    </div>
                    <div>
                      <label htmlFor="profile-phone">Phone Number</label>
                      <input id="profile-phone" type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} maxLength={15} style={profileInputStyle} />
                    </div>
                    <div>
                      <label htmlFor="profile-location">Your Location</label>
                      <input id="profile-location" type="text" placeholder="Example: Chennai" value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value })} maxLength={150} style={profileInputStyle} />
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <label htmlFor="profile-skills">Your Skills</label>
                      <textarea id="profile-skills" rows={4} placeholder="Example: Python, Excel, communication, teaching..." value={profile.skills} onChange={(e) => setProfile({ ...profile, skills: e.target.value })} style={{ ...profileInputStyle, resize: "vertical" }} />
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <label htmlFor="profile-availability">Your Availability</label>
                      <textarea id="profile-availability" rows={3} placeholder="Example: Weekends, evenings from 4 PM to 8 PM..." value={profile.availability} onChange={(e) => setProfile({ ...profile, availability: e.target.value })} maxLength={255} style={{ ...profileInputStyle, resize: "vertical" }} />
                    </div>

                    <div style={profilePreferenceHeadingStyle}>
                      <h3>Smart Job Matching Preferences</h3>
                      <p style={{ color: "#777", lineHeight: "1.6" }}>Tell us when, where and how much you prefer to work. We will use these preferences to recommend suitable jobs.</p>
                    </div>

                    <div>
                      <label htmlFor="preferred-location">Preferred Job Location</label>
                      <input id="preferred-location" type="text" placeholder="Example: Chennai" value={profile.preferred_location} onChange={(e) => setProfile({ ...profile, preferred_location: e.target.value })} maxLength={150} style={profileInputStyle} />
                    </div>
                    <div>
                      <label htmlFor="available-days">Available Working Days</label>
                      <input id="available-days" type="text" placeholder="Example: Saturday, Sunday" value={profile.available_days} onChange={(e) => setProfile({ ...profile, available_days: e.target.value })} style={profileInputStyle} />
                    </div>
                    <div>
                      <label htmlFor="available-hours">Available Working Hours</label>
                      <input id="available-hours" type="text" placeholder="Example: 4 PM - 9 PM" value={profile.available_hours} onChange={(e) => setProfile({ ...profile, available_hours: e.target.value })} maxLength={100} style={profileInputStyle} />
                    </div>
                    <div>
                      <label htmlFor="salary-min">Minimum Expected Salary (₹)</label>
                      <input id="salary-min" type="number" min="0" step="0.01" placeholder="Example: 500" value={profile.preferred_salary_min} onChange={(e) => setProfile({ ...profile, preferred_salary_min: e.target.value })} style={profileInputStyle} />
                    </div>
                    <div>
                      <label htmlFor="salary-max">Maximum Expected Salary (₹)</label>
                      <input id="salary-max" type="number" min="0" step="0.01" placeholder="Example: 1000" value={profile.preferred_salary_max} onChange={(e) => setProfile({ ...profile, preferred_salary_max: e.target.value })} style={profileInputStyle} />
                    </div>
                    <div>
                      <label htmlFor="salary-type">Preferred Salary Type</label>
                      <select id="salary-type" value={profile.preferred_salary_type} onChange={(e) => setProfile({ ...profile, preferred_salary_type: e.target.value })} style={profileInputStyle}>
                        <option value="">Select salary type</option>
                        <option value="hourly">Hourly</option>
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>

                    <div style={replacementCheckboxContainerStyle}>
                      <label htmlFor="replacement-available" style={replacementCheckboxLabelStyle}>
                        <input
                          id="replacement-available"
                          type="checkbox"
                          checked={Boolean(profile.replacement_available)}
                          onChange={(e) =>
                            setProfile({
                              ...profile,
                              replacement_available: e.target.checked
                            })
                          }
                          style={replacementCheckboxStyle}
                        />
                        <span>
                          <strong>Available as a Replacement Worker</strong>
                          <small style={replacementDescriptionStyle}>
                            Allow employers to find your profile when they need a temporary replacement worker. You can enable or disable this anytime.
                          </small>
                        </span>
                      </label>
                    </div>
                  </div>

                  {profileMessage && (
                    <div style={{ marginTop: "20px", padding: "12px 15px", borderRadius: "8px", background: profileError ? "#fff0f0" : "#edfff3", color: profileError ? "#c0392b" : "#218838" }}>
                      {profileMessage}
                    </div>
                  )}

                  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "24px" }}>
                    <button type="submit" className="pt-modal-done" disabled={profileSaving}>
                      {profileSaving ? "Saving..." : "Save Profile"}
                    </button>
                    <button type="button" className="pt-refresh-button" onClick={fetchProfile} disabled={profileSaving || profileLoading}>
                      Reset Changes
                    </button>
                  </div>
                </form>
              )}
            </section>

          ) : activeTab === "settings" ? (
            <section className="pt-listings">

              <div className="pt-listings-heading">
                <div>
                  <h2>Account Settings</h2>
                  <p>Manage your password, notifications and privacy preferences.</p>
                </div>

                <button
                  type="button"
                  className="pt-refresh-button"
                  onClick={fetchSettings}
                  disabled={settingsLoading || settingsSaving}
                >
                  <RefreshCw
                    size={16}
                    className={settingsLoading ? "pt-refreshing" : ""}
                  />
                  Refresh
                </button>
              </div>

              {settingsLoading ? (
                <div className="pt-empty-state">
                  <div className="pt-loading-spinner" />
                  <p>Loading your settings...</p>
                </div>
              ) : (
                <div style={settingsContainerStyle}>

                  {/* CHANGE PASSWORD */}
                  <div style={settingsCardStyle}>
                    <div style={settingsHeaderStyle}>
                      <div style={settingsIconStyle}>
                        <Lock size={22} />
                      </div>
                      <div>
                        <h3 style={settingsTitleStyle}>Change Password</h3>
                        <p style={settingsDescriptionStyle}>
                          Update your password to keep your account secure.
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleChangePassword}>
                      <div style={settingsFormGridStyle}>

                        <div>
                          <label style={settingsLabelStyle}>
                            Current Password
                          </label>
                          <input
                            type="password"
                            autoComplete="current-password"
                            value={passwordForm.current_password}
                            onChange={(e) =>
                              setPasswordForm({
                                ...passwordForm,
                                current_password: e.target.value
                              })
                            }
                            placeholder="Enter current password"
                            style={settingsInputStyle}
                            required
                          />
                        </div>

                        <div>
                          <label style={settingsLabelStyle}>
                            New Password
                          </label>
                          <input
                            type="password"
                            autoComplete="new-password"
                            value={passwordForm.new_password}
                            onChange={(e) =>
                              setPasswordForm({
                                ...passwordForm,
                                new_password: e.target.value
                              })
                            }
                            placeholder="Minimum 8 characters"
                            minLength={8}
                            style={settingsInputStyle}
                            required
                          />
                        </div>

                        <div>
                          <label style={settingsLabelStyle}>
                            Confirm New Password
                          </label>
                          <input
                            type="password"
                            autoComplete="new-password"
                            value={passwordForm.confirm_password}
                            onChange={(e) =>
                              setPasswordForm({
                                ...passwordForm,
                                confirm_password: e.target.value
                              })
                            }
                            placeholder="Re-enter new password"
                            minLength={8}
                            style={settingsInputStyle}
                            required
                          />
                        </div>

                      </div>

                      {passwordMessage && (
                        <div style={{
                          ...settingsMessageStyle,
                          background: passwordError ? "#fff0f0" : "#edfff3",
                          color: passwordError ? "#c0392b" : "#218838"
                        }}>
                          {passwordMessage}
                        </div>
                      )}

                      <button
                        type="submit"
                        className="pt-modal-done"
                        disabled={passwordSaving}
                        style={{ marginTop: "18px" }}
                      >
                        {passwordSaving ? "Updating..." : "Update Password"}
                      </button>
                    </form>
                  </div>

                  {/* NOTIFICATION PREFERENCES */}
                  <div style={settingsCardStyle}>
                    <div style={settingsHeaderStyle}>
                      <div style={settingsIconStyle}>
                        <Bell size={22} />
                      </div>
                      <div>
                        <h3 style={settingsTitleStyle}>
                          Notification Preferences
                        </h3>
                        <p style={settingsDescriptionStyle}>
                          Choose which notification preferences you want enabled.
                        </p>
                      </div>
                    </div>

                    <div style={settingsOptionStyle}>
                      <div>
                        <strong>Job Alerts</strong>
                        <p style={settingsOptionDescriptionStyle}>
                          Enable or disable preferences for job alerts.
                        </p>
                      </div>

                      <label style={settingsToggleLabelStyle}>
                        <input
                          type="checkbox"
                          checked={notificationSettings.job_alerts_enabled}
                          disabled={settingsSaving}
                          onChange={(e) =>
                            handleNotificationChange(
                              "job_alerts_enabled",
                              e.target.checked
                            )
                          }
                          style={settingsCheckboxStyle}
                        />
                        <span>
                          {notificationSettings.job_alerts_enabled
                            ? "Enabled"
                            : "Disabled"}
                        </span>
                      </label>
                    </div>

                    <div style={settingsOptionStyle}>
                      <div>
                        <strong>Application Updates</strong>
                        <p style={settingsOptionDescriptionStyle}>
                          Enable or disable preferences for application status updates.
                        </p>
                      </div>

                      <label style={settingsToggleLabelStyle}>
                        <input
                          type="checkbox"
                          checked={notificationSettings.application_updates_enabled}
                          disabled={settingsSaving}
                          onChange={(e) =>
                            handleNotificationChange(
                              "application_updates_enabled",
                              e.target.checked
                            )
                          }
                          style={settingsCheckboxStyle}
                        />
                        <span>
                          {notificationSettings.application_updates_enabled
                            ? "Enabled"
                            : "Disabled"}
                        </span>
                      </label>
                    </div>

                    <p style={settingsNoteStyle}>
                      These preferences are saved to your account. Actual email
                      or push notification delivery will require a separate
                      notification system.
                    </p>
                  </div>

                  {/* PRIVACY SETTINGS */}
                  <div style={settingsCardStyle}>
                    <div style={settingsHeaderStyle}>
                      <div style={settingsIconStyle}>
                        <Shield size={22} />
                      </div>
                      <div>
                        <h3 style={settingsTitleStyle}>Privacy Settings</h3>
                        <p style={settingsDescriptionStyle}>
                          Manage your profile visibility preferences.
                        </p>
                      </div>
                    </div>

                    <div style={settingsOptionStyle}>
                      <div>
                        <strong>Profile Visibility</strong>
                        <p style={settingsOptionDescriptionStyle}>
                          Allow your profile to be visible to employers.
                        </p>
                      </div>

                      <label style={settingsToggleLabelStyle}>
                        <input
                          type="checkbox"
                          checked={
                            privacySettings.profile_visible_to_employers
                          }
                          disabled={settingsSaving}
                          onChange={(e) =>
                            handlePrivacyChange(e.target.checked)
                          }
                          style={settingsCheckboxStyle}
                        />

                        <span>
                          {privacySettings.profile_visible_to_employers
                            ? "Visible"
                            : "Hidden"}
                        </span>
                      </label>
                    </div>

                    <p style={settingsNoteStyle}>
                      This saves your visibility preference. Employer-facing
                      profile search APIs must also enforce this setting for
                      it to take full effect.
                    </p>
                  </div>

                  {settingsMessage && (
                    <div style={{
                      ...settingsMessageStyle,
                      background: settingsError ? "#fff0f0" : "#edfff3",
                      color: settingsError ? "#c0392b" : "#218838"
                    }}>
                      {settingsMessage}
                    </div>
                  )}

                </div>
              )}
            </section>

          ) : activeTab === "my-applications" ? (
            <section className="pt-listings pt-applications-page">
              <div className="pt-listings-heading">
                <div><h2>My Applications</h2><p>Track the jobs you've applied for.</p></div>
                <button type="button" className="pt-refresh-button" onClick={fetchApplications} disabled={applicationsLoading}>
                  <RefreshCw size={16} className={applicationsLoading ? "pt-refreshing" : ""} /> Refresh
                </button>
              </div>

              <div className="pt-application-summary">
                <div><span>Total Applications</span><strong>{applications.length}</strong></div>
                <div><span>Pending</span><strong>{applications.filter((app) => app.status === "pending").length}</strong></div>
                <div><span>Accepted</span><strong>{applications.filter((app) => app.status === "accepted").length}</strong></div>
                <div><span>Rejected</span><strong>{applications.filter((app) => app.status === "rejected").length}</strong></div>
              </div>

              {applicationsLoading && <div className="pt-empty-state"><div className="pt-loading-spinner" /><p>Loading your applications...</p></div>}

              {!applicationsLoading && applicationsMessage && (
                <div className="pt-empty-state">
                  <p>{applicationsMessage}</p>
                  <button type="button" className="pt-refresh-button" onClick={fetchApplications}>Try Again</button>
                </div>
              )}

              {!applicationsLoading && !applicationsMessage && applications.length === 0 && (
                <div className="pt-empty-state">
                  <div className="pt-empty-icon"><ClipboardList size={30} /></div>
                  <h3>No applications yet</h3>
                  <p>When you apply for a job, your application details and status will appear here.</p>
                  <button type="button" className="pt-modal-done" onClick={() => openTab("find-jobs")}>Explore Jobs</button>
                </div>
              )}

              {!applicationsLoading && !applicationsMessage && applications.length > 0 && (
                <div className="pt-applications-list">
                  {applications.map((app) => (
                    <article className="pt-application-card" key={app.application_id}>
                      <div className="pt-application-card-top">
                        <div className="pt-company-avatar">{(app.employer_name || "C").charAt(0).toUpperCase()}</div>
                        <span className={`pt-application-status ${getStatusClass(app.status)}`}>{formatText(app.status)}</span>
                      </div>
                      <span className="pt-job-category">{formatText(app.job_category)}</span>
                      <h3>{app.title}</h3>
                      <p className="pt-company-name">{app.employer_name || "Company"}</p>
                      <div className="pt-job-meta">
                        <span><MapPin size={15} />{app.job_location || "Location not specified"}</span>
                        <span><Briefcase size={15} />{formatText(app.work_type)}</span>
                        <span><Clock size={15} />{app.working_hours || "Hours not specified"}</span>
                      </div>
                      <div className="pt-application-info">
                        <div><small>Salary</small><strong>{formatSalary(app.salary)}</strong></div>
                        <div><small>Applied on</small><strong>{formatDate(app.applied_at)}</strong></div>
                        <div><small>Interview</small><strong>{app.interview_required == 1 ? "Required" : "Not required"}</strong></div>
                        <div><small>Work Mode</small><strong>{formatText(app.work_mode)}</strong></div>
                      </div>
                      <div className="pt-application-card-footer">
                        <span>Application #{app.application_id}</span>
                        <span>Your availability: {app.availability || "Not provided"}</span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <>
              {activeTab === "find-jobs" && (
                <>
                  <section className="pt-welcome">
                    <div className="pt-welcome-content">
                      <span className="pt-welcome-tag">YOUR NEXT OPPORTUNITY STARTS HERE</span>
                      <h1>Hello, {user?.name || "there"}! <span>👋</span></h1>
                      <p>Find flexible opportunities that fit your lifestyle. Work when you want, where you want.</p>
                      <div className="pt-welcome-points">
                        <span><Clock size={16} /> Flexible hours</span>
                        <span><CalendarDays size={16} /> One-day & weekend jobs</span>
                      </div>
                    </div>
                    <div className="pt-welcome-art">
                      <div className="pt-art-circle"><Briefcase size={65} strokeWidth={1.3} /></div>
                      <div className="pt-art-card"><span className="pt-art-dot" />Opportunities await!</div>
                    </div>
                  </section>

                  <section className="pt-stats">
                    <div className="pt-stat-card">
                      <div className="pt-stat-icon purple"><Briefcase size={21} /></div>
                      <div><span>Total available jobs</span><strong>{jobs.length}</strong></div>
                    </div>
                    <div className="pt-stat-card">
                      <div className="pt-stat-icon orange"><Bookmark size={21} /></div>
                      <div><span>Saved jobs</span><strong>{savedJobs.length}</strong></div>
                    </div>
                    <div className="pt-stat-card">
                      <div className="pt-stat-icon green"><Laptop size={21} /></div>
                      <div><span>Work options</span><strong>2</strong></div>
                    </div>
                  </section>

                  <section className="pt-listings" style={{ marginBottom: "35px" }}>
                    <div className="pt-listings-heading">
                      <div>
                        <h2 style={{ display: "flex", alignItems: "center", gap: "9px" }}>
                          <Sparkles size={22} color="#8050d5" /> Recommended For You
                        </h2>
                        <p>Jobs matched with your skills, location, available days and salary preferences.</p>
                      </div>
                      <button type="button" className="pt-refresh-button" onClick={async () => {
                                setRecommendedLoading(true);
                                setRecommendedMessage("");

                                try {
                                  const response = await fetch(
                                    `${API}/jobs/recommended.php`,
                                    {
                                      method: "GET",
                                      credentials: "include"
                                    }
                                  );

                                  const result = await response.json();

                                  if (response.ok && result.success) {
                                    setRecommendedJobs(
                                      Array.isArray(result.jobs) ? result.jobs : []
                                    );
                                  } else {
                                    setRecommendedMessage(
                                      result.message || "Unable to load recommended jobs."
                                    );
                                  }
                                } catch (error) {
                                  console.error("Recommended jobs error:", error);
                                  setRecommendedMessage(
                                    "Unable to connect to the server. Please try again."
                                  );
                                } finally {
                                  setRecommendedLoading(false);
                                }
                              }} disabled={recommendedLoading}>
                        <RefreshCw size={16} className={recommendedLoading ? "pt-refreshing" : ""} /> Refresh
                      </button>
                    </div>

                    {recommendedLoading && <div className="pt-empty-state"><div className="pt-loading-spinner" /><p>Finding jobs that match your preferences...</p></div>}
                    {!recommendedLoading && recommendedMessage && (
                      <div className="pt-empty-state"><p>{recommendedMessage}</p><button type="button" className="pt-modal-done" onClick={async () => {
                                setRecommendedLoading(true);
                                setRecommendedMessage("");

                                try {
                                  const response = await fetch(
                                    `${API}/jobs/recommended.php`,
                                    {
                                      method: "GET",
                                      credentials: "include"
                                    }
                                  );

                                  const result = await response.json();

                                  if (response.ok && result.success) {
                                    setRecommendedJobs(
                                      Array.isArray(result.jobs) ? result.jobs : []
                                    );
                                  } else {
                                    setRecommendedMessage(
                                      result.message || "Unable to load recommended jobs."
                                    );
                                  }
                                } catch (error) {
                                  console.error("Recommended jobs error:", error);
                                  setRecommendedMessage(
                                    "Unable to connect to the server. Please try again."
                                  );
                                } finally {
                                  setRecommendedLoading(false);
                                }
                              }}>Try Again</button></div>
                    )}
                    {!recommendedLoading && !recommendedMessage && recommendedJobs.length === 0 && (
                      <div className="pt-empty-state">
                        <div className="pt-empty-icon"><Sparkles size={30} /></div>
                        <h3>No recommendations available</h3>
                        <p>Complete your profile with your skills, preferred location, working days and salary preferences to get better recommendations.</p>
                        <button type="button" className="pt-modal-done" onClick={() => openTab("my-profile")}>Update My Preferences</button>
                      </div>
                    )}

                    {!recommendedLoading && !recommendedMessage && recommendedJobs.length > 0 && (
                      <div className="pt-job-grid">
                        {recommendedJobs.slice(0, 4).map((job) => (
                          <article className="pt-job-card" key={job.id} style={{ border: "1px solid #e5dcfa", position: "relative" }}>
                            <div className="pt-job-card-top">
                              <div className="pt-company-avatar">{(job.employer_name || "C").charAt(0).toUpperCase()}</div>
                              <span style={{ background: "#f0eaff", color: "#7042bd", padding: "7px 10px", borderRadius: "20px", fontSize: "12px", fontWeight: "700" }}>
                                {Number(job.match_score || 0)}% Match
                              </span>
                            </div>
                            <span className="pt-job-category">{formatText(job.job_category)}</span>
                            <h3>{job.title}</h3>
                            <p className="pt-company-name">{job.employer_name || "Company"}</p>
                            <div className="pt-job-meta">
                              <span><MapPin size={15} />{job.location || "Location not specified"}</span>
                              <span><Clock size={15} />{job.working_hours || "Hours not specified"}</span>
                              <span><Briefcase size={15} />{formatText(job.work_type)}</span>
                            </div>
                            <div className="pt-job-tags">
                              <span>{job.work_mode === "remote" ? <><Laptop size={14} /> Remote</> : <><Building2 size={14} /> In Person</>}</span>
                              {job.interview_required == 1 && <span>Interview required</span>}
                            </div>
                            <div style={{ marginTop: "13px", padding: "12px", borderRadius: "9px", background: "#faf8ff" }}>
                              <strong style={{ display: "block", fontSize: "12px", color: "#7042bd", marginBottom: "7px" }}>Why this job matches</strong>
                              {Array.isArray(job.match_reasons) && job.match_reasons.length > 0 ? (
                                <ul style={{ margin: 0, paddingLeft: "18px", color: "#666", fontSize: "12px", lineHeight: "1.7" }}>
                                  {job.match_reasons.map((reason, index) => <li key={index}>{reason}</li>)}
                                </ul>
                              ) : (
                                <span style={{ color: "#777", fontSize: "12px" }}>Complete more profile preferences to improve your match.</span>
                              )}
                            </div>
                            <div className="pt-job-card-footer">
                              <div><span>Salary</span><strong>{formatSalaryWithType(job.salary, job.salary_type)}</strong></div>
                              <button type="button" onClick={() => openJobDetails(job)}>View Details <ArrowRight size={16} /></button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}

              {activeTab === "urgent-jobs" && (
                <section className="pt-search-section">
                  <div className="pt-section-heading">
                    <div><h2>Instant & Short-Duration Jobs</h2><p>Find one-day, weekend, temporary and part-time opportunities.</p></div>
                  </div>
                  <div className="pt-search-panel">
                    <div className="pt-filter-select">
                      <CalendarDays size={18} />
                      <select value={urgentType} onChange={(e) => setUrgentType(e.target.value)}>
                        <option value="all">All Short-Duration Jobs</option>
                        <option value="one_day">One-Day Jobs</option>
                        <option value="weekend">Weekend Jobs</option>
                        <option value="temporary">Temporary Jobs</option>
                        <option value="part_time">Part-Time Jobs</option>
                      </select>
                    </div>
                  </div>
                </section>
              )}

              {activeTab === "recurring-jobs" && (
                <section className="pt-search-section">
                  <div className="pt-section-heading">
                    <div>
                      <h2>Recurring Part-Time Jobs</h2>
                      <p>Find regular part-time opportunities with weekly, weekend, evening or alternate-day schedules.</p>
                    </div>
                  </div>
                </section>
              )}

              <section className="pt-search-section">
                <div className="pt-section-heading">
                  <div>
                    <h2>
                      {activeTab === "saved-jobs" ? "Your Saved Jobs" :
                        activeTab === "urgent-jobs" ? "Find Short-Duration Opportunities" :
                        activeTab === "recurring-jobs" ? "Find Regular Part-Time Work" :
                        "Explore Opportunities"}
                    </h2>
                    <p>
                      {activeTab === "saved-jobs" ? "Jobs you've bookmarked for later." :
                        activeTab === "urgent-jobs" ? "Use the filters below to find work that fits your schedule." :
                        activeTab === "recurring-jobs" ? "Discover jobs that offer regular working days." :
                        "Discover part-time jobs that match your interests."}
                    </p>
                  </div>
                </div>

                <div className="pt-search-panel">
                  <div className="pt-search-input">
                    <Search size={20} />
                    <input type="text" placeholder="Job title, company or location..." value={search} onChange={(e) => setSearch(e.target.value)} />
                  </div>
                  <div className="pt-filter-select">
                    <SlidersHorizontal size={18} />
                    <select value={category} onChange={(e) => setCategory(e.target.value)}>
                      <option value="all">All Categories</option>
                      <option value="tech">Technology</option>
                      <option value="teaching">Teaching</option>
                      <option value="support">Support</option>
                      <option value="sales">Sales</option>
                      <option value="local_services">Local Services</option>
                    </select>
                  </div>
                  <div className="pt-filter-select">
                    <select value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
                      <option value="all">All Work Modes</option>
                      <option value="remote">Remote</option>
                      <option value="in_person">In Person</option>
                    </select>
                  </div>
                </div>
              </section>

              <section className="pt-listings">
                <div className="pt-listings-heading">
                  <div>
                    <h2>
                      {activeTab === "saved-jobs" ? "Saved Opportunities" :
                        activeTab === "urgent-jobs" ? "Urgent & Short-Duration Opportunities" :
                        activeTab === "recurring-jobs" ? "Recurring Opportunities" :
                        "Latest Jobs"}
                    </h2>
                    <p>Find the opportunity that works for you.</p>
                  </div>
                  <span className="pt-results-count">{filteredJobs.length} {filteredJobs.length === 1 ? "job" : "jobs"} found</span>
                </div>

                {loading && <div className="pt-empty-state"><div className="pt-loading-spinner" /><p>Finding opportunities for you...</p></div>}
                {!loading && message && <div className="pt-empty-state"><p>{message}</p></div>}

                {!loading && !message && filteredJobs.length === 0 && (
                  <div className="pt-empty-state">
                    <div className="pt-empty-icon"><Briefcase size={30} /></div>
                    <h3>
                      {activeTab === "saved-jobs" ? "No saved jobs yet" :
                        activeTab === "urgent-jobs" ? "No short-duration jobs found" :
                        activeTab === "recurring-jobs" ? "No recurring jobs found" :
                        jobs.length === 0 ? "No jobs available yet" : "No matching jobs found"}
                    </h3>
                    <p>
                      {activeTab === "saved-jobs" ? "Bookmark jobs you like and they will appear here." :
                        activeTab === "urgent-jobs" ? "Try another job type or check back when employers post new opportunities." :
                        activeTab === "recurring-jobs" ? "Regular part-time opportunities will appear here when employers post recurring jobs." :
                        jobs.length === 0 ? "New opportunities will appear here when employers post jobs." :
                        "Try changing your search or filters."}
                    </p>
                  </div>
                )}

                <div className="pt-job-grid">
                  {filteredJobs.map((job) => (
                    <article className="pt-job-card" key={job.id}>
                      <div className="pt-job-card-top">
                        <div className="pt-company-avatar">{(job.employer_name || "C").charAt(0).toUpperCase()}</div>
                        <button className={`pt-save-button ${savedJobs.includes(String(job.id)) ? "saved" : ""}`} type="button" onClick={() => toggleSave(job.id)} disabled={savingJobId === String(job.id)} aria-label={savedJobs.includes(String(job.id)) ? "Remove saved job" : "Save job"}>
                          <Bookmark size={19} fill={savedJobs.includes(String(job.id)) ? "currentColor" : "none"} />
                        </button>
                      </div>
                      <span className="pt-job-category">{formatText(job.job_category)}</span>
                      <h3>{job.title}</h3>
                      <p className="pt-company-name">{job.employer_name || "Company"}</p>
                      <div className="pt-job-meta">
                        <span><MapPin size={15} />{job.location || "Location not specified"}</span>
                        <span><Clock size={15} />{job.working_hours || "Hours not specified"}</span>
                        <span><Briefcase size={15} />{formatText(job.work_type)}</span>
                      </div>

                      {activeTab === "recurring-jobs" && job.working_days && (
                        <div className="pt-job-tags">
                          <span><CalendarDays size={14} /> Working Days: {job.working_days}</span>
                        </div>
                      )}

                      <div className="pt-job-tags">
                        <span>{job.work_mode === "remote" ? <><Laptop size={14} /> Remote</> : <><Building2 size={14} /> In Person</>}</span>
                        {job.interview_required == 1 && <span>Interview required</span>}
                      </div>
                      <div className="pt-job-card-footer">
                        <div><span>Salary</span><strong>{formatSalaryWithType(job.salary, job.salary_type)}</strong></div>
                        <button type="button" onClick={() => openJobDetails(job)}>View Details <ArrowRight size={16} /></button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </>
          )}

          <footer className="pt-footer">
            <p>© 2026 PartTimeHub. Find work that fits your life.</p>
          </footer>
        </div>
      </main>

      {selectedJob && (
        <div className="pt-modal-overlay" onClick={closeJobDetails}>
          <div className="pt-job-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pt-modal-header">
              <div>
                <span className="pt-job-category">{formatText(selectedJob.job_category)}</span>
                <h2>{selectedJob.title}</h2>
                <p>{selectedJob.employer_name || "Company"}</p>
              </div>
              <button type="button" className="pt-modal-close" onClick={closeJobDetails} aria-label="Close job details"><X size={22} /></button>
            </div>

            <div className="pt-modal-salary">
              <span>Salary</span>
              <strong>{formatSalaryWithType(selectedJob.salary, selectedJob.salary_type)}</strong>
            </div>

            <h3>Job Description</h3>
            <p className="pt-modal-description">{selectedJob.description || "No description provided."}</p>

            <div className="pt-modal-details">
              <div><MapPin size={18} /><span><small>Location</small><strong>{selectedJob.location || "Not specified"}</strong></span></div>
              <div><Clock size={18} /><span><small>Working Hours</small><strong>{selectedJob.working_hours || "Not specified"}</strong></span></div>
              <div><Briefcase size={18} /><span><small>Job Type</small><strong>{formatText(selectedJob.work_type)}</strong></span></div>
              <div><Building2 size={18} /><span><small>Work Mode</small><strong>{formatText(selectedJob.work_mode)}</strong></span></div>
              {selectedJob.working_days && (
                <div><CalendarDays size={18} /><span><small>Working Days</small><strong>{selectedJob.working_days}</strong></span></div>
              )}
            </div>

            <div className="pt-modal-interview">
              {selectedJob.interview_required == 1
                ? "An interview is required for this job."
                : "No interview is required for this job."}
            </div>

            {applicationMessage && <div className="pt-application-message">{applicationMessage}</div>}

            {appliedJobs.includes(String(selectedJob.id)) ? (
              <button type="button" className="pt-already-applied" disabled>Already Applied</button>
            ) : !applicationFormVisible ? (
              <button type="button" className="pt-modal-done" onClick={() => { setApplicationMessage(""); setApplicationFormVisible(true); }}>
                Apply Now
              </button>
            ) : (
              <form className="pt-application-form" onSubmit={handleApply}>
                <h3>Apply for this Job</h3>
                <p className="pt-application-note">Your registered name, email and phone will be used automatically. No resume is required.</p>

                <label htmlFor="applicant-location">Your Location</label>
                <input id="applicant-location" type="text" placeholder="Enter your current location" value={applicantLocation} onChange={(e) => setApplicantLocation(e.target.value)} maxLength={150} required />

                <label htmlFor="applicant-skills">Your Skills</label>
                <textarea id="applicant-skills" placeholder="Example: Excel, communication, typing..." value={skills} onChange={(e) => setSkills(e.target.value)} rows={3} required />

                <label htmlFor="applicant-availability">Your Availability</label>
                <input id="applicant-availability" type="text" placeholder="Example: Weekends / 4 PM to 8 PM" value={availability} onChange={(e) => setAvailability(e.target.value)} maxLength={150} required />

                <button type="submit" className="pt-modal-done" disabled={submittingApplication}>
                  {submittingApplication ? "Submitting..." : "Submit Application"}
                </button>

                <button type="button" className="pt-application-cancel" onClick={() => { setApplicationFormVisible(false); setApplicationMessage(""); }} disabled={submittingApplication}>
                  Cancel
                </button>
              </form>
            )}

            <button type="button" className="pt-application-close" onClick={closeJobDetails}>Close Details</button>
          </div>
        </div>
      )}
    </div>
  );
}

// GROUP APPLICATION STYLES

const groupGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
  gap: "22px",
  marginTop: "25px"
};

const groupPanelStyle = {
  background: "#fff",
  padding: "25px",
  border: "1px solid #e8e5ef",
  borderRadius: "14px",
  boxShadow: "0 4px 18px rgba(30, 20, 60, 0.04)"
};

const groupIconStyle = {
  width: "48px",
  height: "48px",
  borderRadius: "12px",
  background: "#f0eaff",
  color: "#7545c8",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  marginBottom: "15px"
};

const groupDescriptionStyle = {
  color: "#777",
  fontSize: "14px",
  lineHeight: "1.6",
  minHeight: "45px",
  marginBottom: "20px"
};

const groupLabelStyle = {
  display: "block",
  fontSize: "13px",
  fontWeight: "600",
  marginTop: "14px",
  marginBottom: "6px",
  color: "#514b60"
};

const groupInputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px",
  border: "1px solid #dedbe7",
  borderRadius: "8px",
  fontSize: "14px",
  background: "#fff"
};

const groupMessageStyle = {
  marginTop: "20px",
  padding: "13px 16px",
  borderRadius: "9px",
  background: "#f0eaff",
  color: "#6540a8",
  fontSize: "14px",
  lineHeight: "1.6"
};

const groupListStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
  gap: "20px"
};

const groupCardStyle = {
  background: "#fff",
  border: "1px solid #e8e5ef",
  borderRadius: "13px",
  padding: "22px",
  boxShadow: "0 4px 15px rgba(30, 20, 60, 0.04)"
};

const groupCardHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: "12px"
};

const groupStatusStyle = {
  background: "#f0eaff",
  color: "#7042bd",
  borderRadius: "20px",
  padding: "6px 10px",
  fontSize: "11px",
  fontWeight: "700"
};

const groupInviteStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "12px",
  background: "#faf8ff",
  border: "1px dashed #cfc0ed",
  borderRadius: "9px",
  padding: "13px",
  marginTop: "18px"
};

const groupFooterStyle = {
  marginTop: "15px",
  color: "#777",
  fontSize: "12px"
};

// PROFILE STYLES

const profileFormStyle = {
  maxWidth: "760px",
  background: "#ffffff",
  padding: "28px",
  borderRadius: "14px",
  border: "1px solid #e8e5ef",
  boxShadow: "0 4px 18px rgba(30, 20, 60, 0.04)"
};

const profileAvatarStyle = {
  width: "70px",
  height: "70px",
  borderRadius: "50%",
  background: "#eee7ff",
  color: "#7545c8",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "28px",
  fontWeight: "700",
  marginBottom: "12px"
};

const profileGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
  gap: "20px"
};

const profileInputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px 14px",
  border: "1px solid #dedbe7",
  borderRadius: "8px",
  fontSize: "14px",
  background: "#ffffff",
  color: "#333333",
  outline: "none"
};

const profilePreferenceHeadingStyle = {
  gridColumn: "1 / -1",
  marginTop: "15px",
  paddingTop: "22px",
  borderTop: "1px solid #eee"
};

// REPLACEMENT WORKER CHECKBOX STYLES

const replacementCheckboxContainerStyle = {
  gridColumn: "1 / -1",
  background: "#faf8ff",
  border: "1px solid #e5dcfa",
  borderRadius: "10px",
  padding: "18px",
  marginTop: "5px"
};

const replacementCheckboxLabelStyle = {
  display: "flex",
  alignItems: "flex-start",
  gap: "12px",
  cursor: "pointer",
  color: "#514b60",
  lineHeight: "1.5"
};

const replacementCheckboxStyle = {
  width: "18px",
  height: "18px",
  marginTop: "3px",
  accentColor: "#7545c8",
  cursor: "pointer",
  flexShrink: 0
};

const replacementDescriptionStyle = {
  display: "block",
  color: "#777",
  fontSize: "13px",
  fontWeight: "400",
  marginTop: "5px",
  lineHeight: "1.6"
};

// SETTINGS STYLES

const settingsContainerStyle = {
  display: "grid",
  gridTemplateColumns: "1fr",
  gap: "22px",
  maxWidth: "850px"
};

const settingsCardStyle = {
  background: "#ffffff",
  border: "1px solid #e8e5ef",
  borderRadius: "14px",
  padding: "25px",
  boxShadow: "0 4px 18px rgba(30, 20, 60, 0.04)"
};

const settingsHeaderStyle = {
  display: "flex",
  alignItems: "center",
  gap: "15px",
  marginBottom: "22px"
};

const settingsIconStyle = {
  width: "48px",
  height: "48px",
  minWidth: "48px",
  borderRadius: "12px",
  background: "#f0eaff",
  color: "#7545c8",
  display: "flex",
  alignItems: "center",
  justifyContent: "center"
};

const settingsTitleStyle = {
  margin: "0 0 5px",
  fontSize: "18px",
  color: "#332b45"
};

const settingsDescriptionStyle = {
  margin: 0,
  fontSize: "13px",
  color: "#777",
  lineHeight: "1.6"
};

const settingsFormGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "17px"
};

const settingsLabelStyle = {
  display: "block",
  marginBottom: "7px",
  fontSize: "13px",
  fontWeight: "600",
  color: "#514b60"
};

const settingsInputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px 14px",
  border: "1px solid #dedbe7",
  borderRadius: "8px",
  fontSize: "14px",
  background: "#fff",
  color: "#333"
};

const settingsOptionStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "15px",
  flexWrap: "wrap",
  padding: "17px 0",
  borderTop: "1px solid #eee"
};

const settingsOptionDescriptionStyle = {
  margin: "5px 0 0",
  fontSize: "13px",
  color: "#777",
  lineHeight: "1.5"
};

const settingsToggleLabelStyle = {
  display: "flex",
  alignItems: "center",
  gap: "9px",
  fontSize: "13px",
  fontWeight: "600",
  color: "#7545c8",
  cursor: "pointer"
};

const settingsCheckboxStyle = {
  width: "18px",
  height: "18px",
  accentColor: "#7545c8",
  cursor: "pointer"
};

const settingsNoteStyle = {
  margin: "13px 0 0",
  padding: "12px",
  background: "#faf8ff",
  borderRadius: "8px",
  color: "#777",
  fontSize: "12px",
  lineHeight: "1.6"
};

const settingsMessageStyle = {
  padding: "13px 15px",
  borderRadius: "8px",
  fontSize: "13px",
  lineHeight: "1.6"
};

export default JobSeekerDashboard;

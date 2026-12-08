
import React, { useState } from "react";

function PostJob() {
  const initialFormData = {
    title: "",
    description: "",
    job_category: "tech",
    work_mode: "remote",
    location: "",
    salary: "",
    salary_type: "hourly",
    work_type: "part_time",
    working_hours: "",
    working_days: []
  };

  const [formData, setFormData] = useState(initialFormData);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleDayChange = (e) => {
    const { value, checked } = e.target;

    setFormData((previous) => ({
      ...previous,
      working_days: checked
        ? [...previous.working_days, value]
        : previous.working_days.filter((day) => day !== value)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");

    if (formData.working_days.length === 0) {
      setMessage("Please select at least one working day.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost/PartTimeHub/backend/jobs/create.php",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          credentials: "include",
          body: JSON.stringify({
            ...formData,
            working_days: formData.working_days.join(",")
          })
        }
      );

      const result = await response.json();

      setMessage(
        result.message || "Something went wrong."
      );

      if (response.ok && result.success) {
        setFormData({ ...initialFormData });
      }

    } catch (error) {
      console.error("Job posting error:", error);
      setMessage("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.heading}>Post a Part-Time Job</h1>

        <p style={styles.subtitle}>
          Find the right people for your job opportunities.
        </p>

        <form onSubmit={handleSubmit}>

          <label style={styles.label}>Job Title</label>
          <input
            style={styles.input}
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="Example: React Developer"
            required
          />

          <label style={styles.label}>Job Description</label>
          <textarea
            style={styles.input}
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Describe the job responsibilities..."
            rows="4"
            required
          />

          <label style={styles.label}>Job Category</label>
          <select
            style={styles.input}
            name="job_category"
            value={formData.job_category}
            onChange={handleChange}
          >
            <option value="tech">Technology</option>
            <option value="teaching">Teaching</option>
            <option value="support">Support</option>
            <option value="sales">Sales</option>
            <option value="local_services">Local Services</option>
          </select>

          <label style={styles.label}>Work Mode</label>
          <select
            style={styles.input}
            name="work_mode"
            value={formData.work_mode}
            onChange={handleChange}
          >
            <option value="remote">Remote / Work From Home</option>
            <option value="in_person">In-Person</option>
          </select>

          <label style={styles.label}>Location</label>
          <select
            style={styles.input}
            name="location"
            value={formData.location}
            onChange={handleChange}
            required
          >
            <option value="">Select Location</option>
            <option value="Chennai">Chennai</option>
            <option value="Tambaram">Tambaram</option>
            <option value="Velachery">Velachery</option>
            <option value="OMR">OMR</option>
            <option value="Adyar">Adyar</option>
            <option value="Guindy">Guindy</option>
            <option value="Porur">Porur</option>
            <option value="Anna Nagar">Anna Nagar</option>
          </select>

          <label style={styles.label}>Salary (₹)</label>
          <input
            style={styles.input}
            type="number"
            name="salary"
            value={formData.salary}
            onChange={handleChange}
            placeholder="Example: 500"
            min="0"
          />

          <label style={styles.label}>Salary Type</label>
          <select
            style={styles.input}
            name="salary_type"
            value={formData.salary_type}
            onChange={handleChange}
          >
            <option value="hourly">Per Hour</option>
            <option value="daily">Per Day</option>
            <option value="weekly">Per Week</option>
            <option value="monthly">Per Month</option>
          </select>

          <label style={styles.label}>Job Type</label>
          <select
            style={styles.input}
            name="work_type"
            value={formData.work_type}
            onChange={handleChange}
          >
            <option value="one_day">One Day</option>
            <option value="part_time">Part Time</option>
            <option value="weekend">Weekend</option>
            <option value="temporary">Temporary</option>
            <option value="recurring">Recurring</option>
          </select>

          <label style={styles.label}>Working Hours</label>
          <input
            style={styles.input}
            name="working_hours"
            value={formData.working_hours}
            onChange={handleChange}
            placeholder="Example: 4 PM - 8 PM"
            required
          />

          <label style={styles.label}>Working Days</label>

          <div style={styles.daysContainer}>
            {[
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
              "Sunday"
            ].map((day) => (
              <label key={day} style={styles.dayOption}>
                <input
                  type="checkbox"
                  value={day}
                  checked={formData.working_days.includes(day)}
                  onChange={handleDayChange}
                />
                {day}
              </label>
            ))}
          </div>

          <button
            style={styles.button}
            type="submit"
            disabled={loading}
          >
            {loading ? "Posting..." : "Post Job"}
          </button>

          {message && (
            <p style={styles.message}>{message}</p>
          )}

        </form>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f5f6ff",
    padding: "40px 20px"
  },
  card: {
    maxWidth: "650px",
    margin: "auto",
    background: "#ffffff",
    padding: "35px",
    borderRadius: "16px",
    boxShadow: "0 5px 25px rgba(0,0,0,0.08)"
  },
  heading: {
    color: "#252238",
    marginBottom: "8px"
  },
  subtitle: {
    color: "#777",
    marginBottom: "25px"
  },
  label: {
    display: "block",
    fontWeight: "600",
    marginTop: "18px",
    marginBottom: "8px"
  },
  input: {
    width: "100%",
    padding: "12px",
    border: "1px solid #ddd",
    borderRadius: "8px",
    fontSize: "14px",
    boxSizing: "border-box"
  },
  daysContainer: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "12px",
    padding: "15px",
    border: "1px solid #ddd",
    borderRadius: "8px"
  },
  dayOption: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "14px",
    cursor: "pointer"
  },
  button: {
    width: "100%",
    padding: "14px",
    marginTop: "25px",
    background: "#7548e8",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer"
  },
  message: {
    marginTop: "15px",
    textAlign: "center",
    fontWeight: "bold"
  }
};

export default PostJob;

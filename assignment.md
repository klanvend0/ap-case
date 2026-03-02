🧪 Senior Full Stack Developer Assignment
Thank you for your interest in joining our team!
We are building an energy monitoring platform for B2B clients. We are looking for a senior full stack developer with solid architectural skills, security awareness, and clean code practices.

🎯 The Challenge
You are tasked with developing a simplified energy monitoring backend and dashboard for enterprise customers.
Each organization can have multiple users and energy meters. Instead of sending consumption data directly, meters send index (reading) data. The system should compute consumption based on the difference between the last and current index readings and store both.

🛠️ Requirements

1. Backend (Node.js)
   Build a RESTful API with the following features:
   🔐 Authentication & Authorization
   Use JWT-based authentication
   There are two roles: admin and user
   Admins are not bound to any organization
   Users belong to an organization
   Admins can:
   Create/delete organizations
   Create/delete users
   Create/delete meters
   Users can only access data and meters belonging to their own organization
   Use authorization middleware to enforce this
   📥 Data Ingestion
   Endpoint: POST /meter-readings
   Accepts: meterId, timestamp, index_kwh
   The backend should:
   Calculate consumption based on previous index for the same meter
   Store both the index and calculated consumption in the database
   Handle errors properly. For example: A new reading cannot be lower than the old one for a given meter
   Apply rate limiting (Bonus)
   🧑‍💼 Admin & Management Endpoints
   POST /organizations, DELETE /organizations/:id (admin only)
   POST /users, DELETE /users/:id (admin only)
   POST /meters, DELETE /meters/:id (admin only)
   📊 Data Reporting
   GET /report
   Returns energy consumption per meter and per organization for the last 24 hours
   Users should be able to filter meters
   Users only see data for their own organization
   Admins can see all organizations’ data
2. Frontend (React.js)
   A simple dashboard that:
   Allows users to log in
   Shows their organization's meters and consumption over the last 24 hours
   A select box is required for selecting desired meters
   No fancy design is needed — we’re looking at structure and clarity.
3. Data Model & Migrations
   Design a PostgreSQL schema to support:
   Organizations
   Users
   Meters
   Indexes & Calculated Consumption
   Write a migration that creates a default admin user with a secure password (e.g., admin@example.com / admin123)
4. Bonus Features (Optional)
   Meter-level access control:
   Assign specific meters to specific users
   Users can only see data for the meters they are assigned to
   Only admins can do this operation
   Unit tests and/or integration tests
   ✅ Submission Guidelines
   Push your code to a GitHub repo and share the link
   Include a README.md with:
   Setup & run instructions
   API documentation or Postman collection (optional)
   Any assumptions or trade-offs you made
   Time spent (approx.)

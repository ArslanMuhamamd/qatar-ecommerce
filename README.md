
# 🛒 Qatar E-Commerce

### Full-Stack E-Commerce Web Application

A full-stack e-commerce web application developed by **Muhammad Arsalan**, using React.js, Node.js, Express.js, and MongoDB.

The project is structured with separate frontend and backend applications and demonstrates full-stack development, REST API architecture, database integration, and modern web development practices.

**Developer:** Muhammad Arsalan  
**Location:** Doha, Qatar  
**GitHub:** [ArslanMuhamamd](https://github.com/ArslanMuhamamd)  
**Repository:** [Qatar E-Commerce](https://github.com/ArslanMuhamamd/qatar-ecommerce)

---

## 📌 Project Overview

Qatar E-Commerce is a full-stack web application designed around an online shopping platform.

The project combines a React-based frontend with a Node.js and Express.js backend, supported by MongoDB and Mongoose.

It provides a practical foundation for developing e-commerce functionality, managing application data, handling API requests, and building user-facing interfaces.

The project also includes dependencies for multilingual support, authentication, image management, and API security.

## ✨ Key Development Areas

### 1. Frontend Development
- Component-based user interface using React.js.
- Frontend development and production builds with Vite.
- Client-side routing using React Router.
- JavaScript-based application development.
- English and Arabic localization using i18next and React i18next.

### 2. Backend Development
- Node.js and Express.js server architecture.
- REST API development and backend integration.
- API request and response handling.
- Middleware-based backend organization.

### 3. Database Integration
- MongoDB database integration using Mongoose.
- Document-based data models.
- Support for application data storage and retrieval.

### 4. Authentication and Security Tooling
The backend includes dependencies for:
- JSON Web Token (JWT) authentication.
- Password hashing using bcryptjs.
- API rate limiting.
- Cross-origin request configuration (CORS).
- Environment variable management with dotenv.

### 5. Product Image Management
The project includes libraries for:
- Multipart file uploads with Multer.
- Cloud-based media management with Cloudinary.
- File-type validation tooling.

Repository commit history also references multi-image product uploads and gallery development.

> Note: Some capabilities listed above are identified from project dependencies and commit history. Their complete implementation should be verified in the application source code.

---

## 🛠 Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React.js 19 | Frontend component development |
| Vite 8 | Development server and build tooling |
| JavaScript | Application logic |
| React Router DOM 7 | Client-side routing |
| i18next | Internationalization |
| React i18next | React localization integration |
| CSS | Application styling |
| ESLint | Code quality and linting |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript server runtime |
| Express.js 5 | Backend framework and APIs |
| MongoDB | NoSQL database |
| Mongoose 9 | MongoDB object modeling |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT handling |
| Cloudinary | Cloud media management |
| Multer | File upload middleware |
| express-rate-limit | API request rate limiting |
| CORS | Cross-origin resource sharing |
| dotenv | Environment configuration |
| file-type | File-type detection |

### Development Tools

- Git and GitHub — Version control and source management.
- ESLint — Frontend code linting.
- npm — Dependency management.
- mongodb-memory-server — Development dependency for in-memory MongoDB.

---

## 📁 Project Structure

```text
qatar-ecommerce/
│
├── client/
│   └── package.json
│
├── server/
│   └── package.json
│
├── .gitignore
│
└── README.md
```

**client/** contains the React frontend application.

**server/** contains the Node.js and Express backend application.

Additional source files and folders are maintained within these directories.

---

## ⚙️ Prerequisites

Before running the application locally, ensure that you have:

- Node.js compatible with the project's dependencies.
- npm installed.
- Git installed.
- A MongoDB instance or MongoDB Atlas connection.
- Appropriate configuration for external services used by the project.

Use a current Node.js version supported by Vite 8 and the backend packages.

---

## 🚀 Installation and Setup

### Step 1 — Clone the repository

```bash
git clone https://github.com/ArslanMuhamamd/qatar-ecommerce.git
```

Navigate into the project:

```bash
cd qatar-ecommerce
```

### Step 2 — Install frontend dependencies

```bash
cd client
npm install
```

Start the frontend development server:

```bash
npm run dev
```

Vite will display the local development URL in your terminal.

### Step 3 — Install backend dependencies

Open a second terminal and navigate to the backend:

```bash
cd qatar-ecommerce/server
npm install
```

Start the backend in development mode:

```bash
npm run dev
```

For normal server startup:

```bash
npm start
```

The backend uses `server.js` as its startup entry point.

### Step 4 — Configure environment variables

The backend uses dotenv for environment configuration.

Create a `.env` file inside the `server` directory and configure the variables required by your actual server implementation.

Typical application configurations may include:

```env
# Example names only — confirm against server code

PORT=<server-port>
MONGODB_URI=<mongodb-connection-string>
JWT_SECRET=<secure-random-secret>

CLOUDINARY_CLOUD_NAME=<cloud-name>
CLOUDINARY_API_KEY=<api-key>
CLOUDINARY_API_SECRET=<api-secret>
```

**Important:** The variable names above are examples, not verified names from this repository. Check the backend source code and use the exact environment-variable names it expects.

Never commit passwords, tokens, API secrets, or `.env` files to GitHub.

---

## 📜 Available Commands

### Frontend

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run build` | Create production frontend build |
| `npm run preview` | Preview production frontend build |
| `npm run lint` | Run ESLint |

### Backend

| Command | Description |
|---|---|
| `npm run dev` | Start Node.js server in watch mode |
| `npm start` | Start the Node.js server |

The backend currently has a placeholder test script that exits with an error. Automated tests should be documented after a working test suite is added.

---

## 🔐 Security Considerations

The backend technology stack includes libraries relevant to:

- Password hashing.
- Token-based authentication.
- API request rate limiting.
- CORS configuration.
- Environment-based secret management.
- Uploaded file-type detection.

Production security depends on correct implementation, input validation, authorization checks, secure configuration, and dependency maintenance.

These controls should be reviewed before deploying the application publicly.

---

## 🌍 Internationalization

The frontend includes:

- i18next
- React i18next

These libraries support multilingual application development.

Repository history includes an **English and Arabic localization** update.

For a Qatar-focused application, multilingual interfaces can improve accessibility and usability for a diverse customer base.

---

## 🖼 Application Screenshots

Screenshots of the application will be added to demonstrate its interface and functionality.

Recommended screenshots:

1. Homepage
2. Product listing
3. Product details and image gallery
4. Login or registration interface, if implemented
5. Shopping cart or checkout, if implemented
6. Administrative interface, if implemented

Screenshots will be included after the relevant application pages are verified.

---

## 🌐 Live Demo

**Deployment:** To be added.

A live application link will be included when a publicly accessible deployment is available.

---

## 🧪 Testing and Future Improvements

Possible improvements include:

- Automated API and frontend tests.
- API documentation and endpoint examples.
- Production deployment documentation.
- Continuous integration workflows.
- Improved accessibility and performance monitoring.
- Additional security testing.
- Expanded project screenshots and demonstrations.

These are planned or recommended improvements, not claims of completed features.

---

## 👨‍💻 Developer

### Muhammad Arsalan

**Full Stack Developer | MERN Stack Developer**

Bachelor of Science in Computer Science (BSCS)

Technical interests and experience:

- Full-stack web application development
- React.js and JavaScript
- Node.js and Express.js
- REST API development
- MongoDB and PostgreSQL
- Git and GitHub
- Application deployment
- Database integration

**GitHub:** https://github.com/ArslanMuhamamd

**Email:** arslanmuhammad.dev@gmail.com

**Location:** Doha, Qatar

---

## 📄 License

The repository does not currently establish a separate open-source license in the verified root files.

All rights are reserved unless an explicit project license is added.

---

### ⭐ Project Purpose

This repository is part of my professional software development portfolio, demonstrating my practical work in frontend development, backend architecture, database integration, and full-stack JavaScript application development.

**Developed by Muhammad Arsalan.**

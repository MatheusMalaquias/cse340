import bcrypt from "bcrypt"
import { body, validationResult } from "express-validator"
import { createUser, authenticateUser, getAllUsers } from "../models/users.js"
import { getVolunteerProjectsByUserId } from "../models/volunteers.js"

// PostgreSQL error code for a UNIQUE constraint violation
const uniqueViolation = "23505"
const saltRounds = 10

// Server-side validation rules for the registration form
const registrationValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required.")
    .isLength({ max: 100 })
    .withMessage("Name cannot exceed 100 characters."),
  body("email")
    .trim()
    .toLowerCase()
    .notEmpty()
    .withMessage("Email is required.")
    .isEmail()
    .withMessage("Please provide a valid email address.")
    .isLength({ max: 100 })
    .withMessage("Email cannot exceed 100 characters."),
  body("password")
    .isLength({ min: 6, max: 72 })
    .withMessage("Password must be between 6 and 72 characters.")
]

const showUserRegistrationForm = async (req, res) => {
  const title = "Register"

  res.render("register", { title })
}

const processUserRegistrationForm = async (req, res) => {
  const results = validationResult(req)

  if (!results.isEmpty()) {
    results.array().forEach((error) => {
      req.flash("error", error.msg)
    })
    return res.redirect("/register")
  }

  const { name, email, password } = req.body

  try {
    const salt = await bcrypt.genSalt(saltRounds)
    const passwordHash = await bcrypt.hash(password, salt)

    await createUser(name, email, passwordHash)

    req.flash("success", "Registration successful! Please log in.")
    res.redirect("/login")
  } catch (error) {
    if (error.code === uniqueViolation) {
      req.flash("error", "An account with that email already exists.")
      return res.redirect("/register")
    }

    console.error("Error registering user:", error)
    req.flash("error", "An error occurred during registration. Please try again.")
    res.redirect("/register")
  }
}

const showLoginForm = async (req, res) => {
  const title = "Login"

  res.render("login", { title })
}

const processLoginForm = async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase()
  const password = String(req.body?.password || "")

  try {
    const user = await authenticateUser(email, password)

    if (!user) {
      req.flash("error", "Invalid email or password.")
      return res.redirect("/login")
    }

    req.session.user = user

    if (process.env.NODE_ENV === "development") {
      console.log("User logged in:", user.email)
    }

    req.flash("success", "Login successful!")
    res.redirect("/dashboard")
  } catch (error) {
    console.error("Error during login:", error)
    req.flash("error", "An error occurred during login. Please try again.")
    res.redirect("/login")
  }
}

const processLogout = async (req, res) => {
  delete req.session.user

  req.flash("success", "Logout successful!")
  res.redirect("/login")
}

// Lets the request continue only if someone is logged in
const requireLogin = (req, res, next) => {
  if (!req.session || !req.session.user) {
    req.flash("error", "You must be logged in to access that page.")
    return res.redirect("/login")
  }

  next()
}

// Returns a middleware that only lets users with the given role continue
const requireRole = (role) => {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      req.flash("error", "You must be logged in to access that page.")
      return res.redirect("/login")
    }

    if (req.session.user.role_name !== role) {
      req.flash("error", "You do not have permission to access that page.")
      return res.redirect("/dashboard")
    }

    next()
  }
}

const showDashboard = async (req, res) => {
  const user = req.session.user
  const volunteerProjects = await getVolunteerProjectsByUserId(user.user_id)
  const title = "Dashboard"

  res.render("dashboard", {
    title,
    name: user.name,
    email: user.email,
    roleName: user.role_name,
    volunteerProjects
  })
}

const showUsersPage = async (req, res) => {
  const users = await getAllUsers()
  const title = "Registered Users"

  res.render("users", { title, users })
}

export {
  registrationValidation,
  showUserRegistrationForm,
  processUserRegistrationForm,
  showLoginForm,
  processLoginForm,
  processLogout,
  requireLogin,
  requireRole,
  showDashboard,
  showUsersPage
}

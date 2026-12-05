import { body, validationResult } from "express-validator"
import {
  getUpcomingProjects,
  getProjectDetails,
  createProject,
  updateProject
} from "../models/projects.js"
import { getAllOrganizations } from "../models/organizations.js"
import { getCategoriesByProjectId } from "../models/categories.js"
import { isUserVolunteering } from "../models/volunteers.js"
import { createNotFoundError, isValidId } from "./errors.js"

const NUMBER_OF_UPCOMING_PROJECTS = 5

// Server-side validation rules for the project forms
const projectValidation = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Project title is required.")
    .isLength({ min: 3, max: 150 })
    .withMessage("Project title must be between 3 and 150 characters."),
  body("description")
    .trim()
    .notEmpty()
    .withMessage("Project description is required.")
    .isLength({ max: 1000 })
    .withMessage("Project description cannot exceed 1000 characters."),
  body("location")
    .trim()
    .notEmpty()
    .withMessage("Project location is required.")
    .isLength({ max: 150 })
    .withMessage("Project location cannot exceed 150 characters."),
  body("date")
    .notEmpty()
    .withMessage("Project date is required.")
    .isISO8601()
    .withMessage("Please provide a valid date."),
  body("organizationId")
    .notEmpty()
    .withMessage("Please select an organization.")
    .isInt({ min: 1 })
    .withMessage("Please select a valid organization.")
]

// Date inputs need the value in YYYY-MM-DD format
const formatDateForInput = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

const showProjectsPage = async (req, res) => {
  const projects = await getUpcomingProjects(NUMBER_OF_UPCOMING_PROJECTS)
  const title = "Upcoming Service Projects"

  res.render("projects", { title, projects })
}

const showProjectDetailsPage = async (req, res, next) => {
  const projectId = req.params.id

  if (!isValidId(projectId)) {
    return next(createNotFoundError())
  }

  const projectDetails = await getProjectDetails(projectId)

  if (!projectDetails) {
    return next(createNotFoundError())
  }

  const categories = await getCategoriesByProjectId(projectId)
  const title = projectDetails.title

  // Only logged-in users have a volunteer status to check
  const user = req.session.user
  const isVolunteering = user ? await isUserVolunteering(user.user_id, projectId) : false

  res.render("project", { title, projectDetails, categories, isVolunteering })
}

const showNewProjectForm = async (req, res) => {
  const organizations = await getAllOrganizations()
  const title = "Add New Service Project"

  res.render("new-project", { title, organizations })
}

const processNewProjectForm = async (req, res) => {
  const results = validationResult(req)

  if (!results.isEmpty()) {
    results.array().forEach((error) => {
      req.flash("error", error.msg)
    })
    return res.redirect("/new-project")
  }

  const { title, description, location, date, organizationId } = req.body

  try {
    const projectId = await createProject(title, description, location, date, organizationId)

    req.flash("success", "New service project created successfully!")
    res.redirect(`/project/${projectId}`)
  } catch (error) {
    console.error("Error creating new project:", error)
    req.flash("error", "There was an error creating the service project.")
    res.redirect("/new-project")
  }
}

const showEditProjectForm = async (req, res, next) => {
  const projectId = req.params.id

  if (!isValidId(projectId)) {
    return next(createNotFoundError())
  }

  const projectDetails = await getProjectDetails(projectId)

  if (!projectDetails) {
    return next(createNotFoundError())
  }

  const organizations = await getAllOrganizations()
  const projectDate = formatDateForInput(projectDetails.project_date)
  const title = "Edit Service Project"

  res.render("edit-project", { title, projectDetails, projectDate, organizations })
}

const processEditProjectForm = async (req, res, next) => {
  const projectId = req.params.id

  if (!isValidId(projectId)) {
    return next(createNotFoundError())
  }

  const results = validationResult(req)

  if (!results.isEmpty()) {
    results.array().forEach((error) => {
      req.flash("error", error.msg)
    })
    return res.redirect(`/edit-project/${projectId}`)
  }

  const projectDetails = await getProjectDetails(projectId)

  if (!projectDetails) {
    return next(createNotFoundError())
  }

  const { title, description, location, date, organizationId } = req.body

  try {
    await updateProject(projectId, title, description, location, date, organizationId)

    req.flash("success", "Service project updated successfully!")
    res.redirect(`/project/${projectId}`)
  } catch (error) {
    console.error("Error updating project:", error)
    req.flash("error", "There was an error updating the service project.")
    res.redirect(`/edit-project/${projectId}`)
  }
}

export {
  projectValidation,
  showProjectsPage,
  showProjectDetailsPage,
  showNewProjectForm,
  processNewProjectForm,
  showEditProjectForm,
  processEditProjectForm
}

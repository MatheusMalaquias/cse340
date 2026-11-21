import { body, validationResult } from "express-validator"
import {
  getAllCategories,
  getCategoryDetails,
  getCategoriesByProjectId,
  createCategory,
  updateCategory,
  updateCategoryAssignments
} from "../models/categories.js"
import { getProjectsByCategoryId, getProjectDetails } from "../models/projects.js"
import { createNotFoundError, isValidId } from "./errors.js"

// PostgreSQL error code for a UNIQUE constraint violation
const UNIQUE_VIOLATION = "23505"

// Server-side validation rules for the category forms
const categoryValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Category name is required.")
    .isLength({ min: 3, max: 100 })
    .withMessage("Category name must be between 3 and 100 characters.")
]

const showCategoriesPage = async (req, res) => {
  const categories = await getAllCategories()
  const title = "Service Project Categories"

  res.render("categories", { title, categories })
}

const showCategoryDetailsPage = async (req, res, next) => {
  const categoryId = req.params.id

  if (!isValidId(categoryId)) {
    return next(createNotFoundError())
  }

  const categoryDetails = await getCategoryDetails(categoryId)

  if (!categoryDetails) {
    return next(createNotFoundError())
  }

  const projects = await getProjectsByCategoryId(categoryId)
  const title = categoryDetails.name

  res.render("category", { title, categoryDetails, projects })
}

const showNewCategoryForm = async (req, res) => {
  const title = "Add New Category"

  res.render("new-category", { title })
}

const processNewCategoryForm = async (req, res) => {
  const results = validationResult(req)

  if (!results.isEmpty()) {
    results.array().forEach((error) => {
      req.flash("error", error.msg)
    })
    return res.redirect("/new-category")
  }

  const { name } = req.body

  try {
    const categoryId = await createCategory(name)

    req.flash("success", "Category added successfully!")
    res.redirect(`/category/${categoryId}`)
  } catch (error) {
    if (error.code === UNIQUE_VIOLATION) {
      req.flash("error", `A category named "${name}" already exists.`)
      return res.redirect("/new-category")
    }

    throw error
  }
}

const showEditCategoryForm = async (req, res, next) => {
  const categoryId = req.params.id

  if (!isValidId(categoryId)) {
    return next(createNotFoundError())
  }

  const categoryDetails = await getCategoryDetails(categoryId)

  if (!categoryDetails) {
    return next(createNotFoundError())
  }

  const title = "Edit Category"

  res.render("edit-category", { title, categoryDetails })
}

const processEditCategoryForm = async (req, res, next) => {
  const categoryId = req.params.id

  if (!isValidId(categoryId)) {
    return next(createNotFoundError())
  }

  const results = validationResult(req)

  if (!results.isEmpty()) {
    results.array().forEach((error) => {
      req.flash("error", error.msg)
    })
    return res.redirect(`/edit-category/${categoryId}`)
  }

  const categoryDetails = await getCategoryDetails(categoryId)

  if (!categoryDetails) {
    return next(createNotFoundError())
  }

  const { name } = req.body

  try {
    await updateCategory(categoryId, name)

    req.flash("success", "Category updated successfully!")
    res.redirect(`/category/${categoryId}`)
  } catch (error) {
    if (error.code === UNIQUE_VIOLATION) {
      req.flash("error", `A category named "${name}" already exists.`)
      return res.redirect(`/edit-category/${categoryId}`)
    }

    throw error
  }
}

const showAssignCategoriesForm = async (req, res, next) => {
  const projectId = req.params.projectId

  if (!isValidId(projectId)) {
    return next(createNotFoundError())
  }

  const projectDetails = await getProjectDetails(projectId)

  if (!projectDetails) {
    return next(createNotFoundError())
  }

  const categories = await getAllCategories()
  const assignedCategories = await getCategoriesByProjectId(projectId)
  const title = "Assign Categories to Project"

  res.render("assign-categories", {
    title,
    projectId,
    projectDetails,
    categories,
    assignedCategories
  })
}

const processAssignCategoriesForm = async (req, res, next) => {
  const projectId = req.params.projectId

  if (!isValidId(projectId)) {
    return next(createNotFoundError())
  }

  const projectDetails = await getProjectDetails(projectId)

  if (!projectDetails) {
    return next(createNotFoundError())
  }

  // No checked box sends no categoryIds, one sends a string, several send an array
  const selectedIds = req.body?.categoryIds || []
  const categoryIds = Array.isArray(selectedIds) ? selectedIds : [selectedIds]
  const validCategoryIds = categoryIds.filter((categoryId) => isValidId(categoryId))

  await updateCategoryAssignments(projectId, validCategoryIds)

  req.flash("success", "Categories updated successfully.")
  res.redirect(`/project/${projectId}`)
}

export {
  categoryValidation,
  showCategoriesPage,
  showCategoryDetailsPage,
  showNewCategoryForm,
  processNewCategoryForm,
  showEditCategoryForm,
  processEditCategoryForm,
  showAssignCategoriesForm,
  processAssignCategoriesForm
}

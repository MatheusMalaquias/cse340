import db from "./db.js"

const getAllCategories = async () => {
  const result = await db.query(`
    SELECT category_id, name
    FROM public.category
    ORDER BY name;
  `)

  return result.rows
}

// Returns one category, or null if the id does not exist
const getCategoryDetails = async (categoryId) => {
  const result = await db.query(
    `
      SELECT category_id, name
      FROM public.category
      WHERE category_id = $1;
    `,
    [categoryId]
  )

  return result.rows.length > 0 ? result.rows[0] : null
}

// Goes through the project_category junction table
const getCategoriesByProjectId = async (projectId) => {
  const result = await db.query(
    `
      SELECT c.category_id, c.name
      FROM public.category AS c
      JOIN public.project_category AS pc
        ON c.category_id = pc.category_id
      WHERE pc.project_id = $1
      ORDER BY c.name;
    `,
    [projectId]
  )

  return result.rows
}

// Inserts a new category and returns its id
const createCategory = async (name) => {
  const result = await db.query(
    `
      INSERT INTO category (name)
      VALUES ($1)
      RETURNING category_id;
    `,
    [name]
  )

  if (result.rows.length === 0) {
    throw new Error("Failed to create category")
  }

  if (process.env.ENABLE_SQL_LOGGING === "true") {
    console.log("Created new category with ID:", result.rows[0].category_id)
  }

  return result.rows[0].category_id
}

// Updates a category name and returns its id
const updateCategory = async (categoryId, name) => {
  const result = await db.query(
    `
      UPDATE category
      SET name = $1
      WHERE category_id = $2
      RETURNING category_id;
    `,
    [name, categoryId]
  )

  if (result.rows.length === 0) {
    throw new Error("Category not found")
  }

  if (process.env.ENABLE_SQL_LOGGING === "true") {
    console.log("Updated category with ID:", categoryId)
  }

  return result.rows[0].category_id
}

// Links one category to one project (used only inside this file)
const assignCategoryToProject = async (categoryId, projectId) => {
  await db.query(
    `
      INSERT INTO project_category (category_id, project_id)
      VALUES ($1, $2);
    `,
    [categoryId, projectId]
  )
}

// Replaces all of a project's categories with the ones in categoryIds
const updateCategoryAssignments = async (projectId, categoryIds) => {
  await db.query(
    `
      DELETE FROM project_category
      WHERE project_id = $1;
    `,
    [projectId]
  )

  for (const categoryId of categoryIds) {
    await assignCategoryToProject(categoryId, projectId)
  }
}

export {
  getAllCategories,
  getCategoryDetails,
  getCategoriesByProjectId,
  createCategory,
  updateCategory,
  updateCategoryAssignments
}

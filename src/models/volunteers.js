import db from "./db.js"

// Signs a user up for a project. Signing up twice does nothing.
const addVolunteer = async (userId, projectId) => {
  await db.query(
    `
      INSERT INTO project_volunteer (user_id, project_id)
      VALUES ($1, $2)
      ON CONFLICT (user_id, project_id) DO NOTHING;
    `,
    [userId, projectId]
  )

  if (process.env.ENABLE_SQL_LOGGING === "true") {
    console.log(`User ${userId} volunteered for project ${projectId}`)
  }
}

// Removes a user from a project's volunteers
const removeVolunteer = async (userId, projectId) => {
  await db.query(
    `
      DELETE FROM project_volunteer
      WHERE user_id = $1 AND project_id = $2;
    `,
    [userId, projectId]
  )

  if (process.env.ENABLE_SQL_LOGGING === "true") {
    console.log(`User ${userId} stopped volunteering for project ${projectId}`)
  }
}

// Returns true if the user is already a volunteer for the project
const isUserVolunteering = async (userId, projectId) => {
  const result = await db.query(
    `
      SELECT 1
      FROM project_volunteer
      WHERE user_id = $1 AND project_id = $2;
    `,
    [userId, projectId]
  )

  return result.rows.length > 0
}

// Returns every project the user volunteered for, with its organization
const getVolunteerProjectsByUserId = async (userId) => {
  const result = await db.query(
    `
      SELECT
        p.project_id,
        p.title,
        p.location,
        p.project_date,
        o.organization_id,
        o.name AS organization_name
      FROM project_volunteer AS pv
      JOIN public.project AS p
        ON pv.project_id = p.project_id
      JOIN public.organization AS o
        ON p.organization_id = o.organization_id
      WHERE pv.user_id = $1
      ORDER BY p.project_date;
    `,
    [userId]
  )

  return result.rows
}

export { addVolunteer, removeVolunteer, isUserVolunteering, getVolunteerProjectsByUserId }

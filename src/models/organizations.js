import db from "./db.js"

const getAllOrganizations = async () => {
  const result = await db.query(`
    SELECT organization_id, name, description, contact_email, logo_filename
    FROM public.organization
    ORDER BY name;
  `)

  return result.rows
}

// Returns one organization, or null if the id does not exist
const getOrganizationDetails = async (organizationId) => {
  const result = await db.query(
    `
      SELECT organization_id, name, description, contact_email, logo_filename
      FROM public.organization
      WHERE organization_id = $1;
    `,
    [organizationId]
  )

  return result.rows.length > 0 ? result.rows[0] : null
}

// Inserts a new organization and returns its id
const createOrganization = async (name, description, contactEmail, logoFilename) => {
  const result = await db.query(
    `
      INSERT INTO organization (name, description, contact_email, logo_filename)
      VALUES ($1, $2, $3, $4)
      RETURNING organization_id;
    `,
    [name, description, contactEmail, logoFilename]
  )

  if (result.rows.length === 0) {
    throw new Error("Failed to create organization")
  }

  if (process.env.ENABLE_SQL_LOGGING === "true") {
    console.log("Created new organization with ID:", result.rows[0].organization_id)
  }

  return result.rows[0].organization_id
}

// Updates an organization and returns its id
const updateOrganization = async (organizationId, name, description, contactEmail, logoFilename) => {
  const result = await db.query(
    `
      UPDATE organization
      SET name = $1, description = $2, contact_email = $3, logo_filename = $4
      WHERE organization_id = $5
      RETURNING organization_id;
    `,
    [name, description, contactEmail, logoFilename, organizationId]
  )

  if (result.rows.length === 0) {
    throw new Error("Organization not found")
  }

  if (process.env.ENABLE_SQL_LOGGING === "true") {
    console.log("Updated organization with ID:", organizationId)
  }

  return result.rows[0].organization_id
}

export { getAllOrganizations, getOrganizationDetails, createOrganization, updateOrganization }

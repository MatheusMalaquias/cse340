import bcrypt from "bcrypt"
import db from "./db.js"

const defaultRole = "user"

// Inserts a new user with the default "user" role and returns its id
const createUser = async (name, email, passwordHash) => {
  const result = await db.query(
    `
      INSERT INTO users (name, email, password_hash, role_id)
      VALUES ($1, $2, $3, (SELECT role_id FROM roles WHERE role_name = $4))
      RETURNING user_id;
    `,
    [name, email, passwordHash, defaultRole]
  )

  if (result.rows.length === 0) {
    throw new Error("Failed to create user")
  }

  if (process.env.ENABLE_SQL_LOGGING === "true") {
    console.log("Created new user with ID:", result.rows[0].user_id)
  }

  return result.rows[0].user_id
}

// Returns the user with their role name, or null if the email does not exist
const findUserByEmail = async (email) => {
  const result = await db.query(
    `
      SELECT u.user_id, u.name, u.email, u.password_hash, r.role_name
      FROM users AS u
      JOIN roles AS r
        ON u.role_id = r.role_id
      WHERE u.email = $1;
    `,
    [email]
  )

  return result.rows.length > 0 ? result.rows[0] : null
}

// Compares a plain text password with the stored bcrypt hash
const verifyPassword = async (password, passwordHash) => {
  return bcrypt.compare(password, passwordHash)
}

// Returns the user without the password hash, or null if the login fails
const authenticateUser = async (email, password) => {
  const user = await findUserByEmail(email)

  if (!user) {
    return null
  }

  const isPasswordValid = await verifyPassword(password, user.password_hash)

  if (!isPasswordValid) {
    return null
  }

  delete user.password_hash
  return user
}

// Returns every user with their role, never the password hash
const getAllUsers = async () => {
  const result = await db.query(`
    SELECT u.user_id, u.name, u.email, r.role_name, u.created_at
    FROM users AS u
    JOIN roles AS r
      ON u.role_id = r.role_id
    ORDER BY u.name;
  `)

  return result.rows
}

export { createUser, authenticateUser, getAllUsers }

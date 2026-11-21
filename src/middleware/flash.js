const flashTypes = ["success", "error", "warning", "info"]

const createEmptyFlash = () => ({
  success: [],
  error: [],
  warning: [],
  info: []
})

// Adds req.flash() and keeps the messages in the session
const flashMiddleware = (req, res, next) => {
  if (!req.session.flash) {
    req.session.flash = createEmptyFlash()
  }

  req.flash = (type, message) => {
    // req.flash("success", "Saved!") adds a message
    if (type && message) {
      req.session.flash[type].push(message)
      return
    }

    // req.flash("error") returns the error messages and clears them
    if (type) {
      const messages = req.session.flash[type] || []
      req.session.flash[type] = []
      return messages
    }

    // req.flash() returns every message and clears them all
    const allMessages = req.session.flash
    req.session.flash = createEmptyFlash()
    return allMessages
  }

  next()
}

// Lets every template call flash()
const flashLocals = (req, res, next) => {
  res.locals.flash = req.flash
  next()
}

const flash = (req, res, next) => {
  flashMiddleware(req, res, () => {
    flashLocals(req, res, next)
  })
}

export { flashTypes }
export default flash

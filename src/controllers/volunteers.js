import { addVolunteer, removeVolunteer } from "../models/volunteers.js"
import { getProjectDetails } from "../models/projects.js"
import { createNotFoundError, isValidId } from "./errors.js"

// The remove form on the dashboard sends from=dashboard to come back there
const getRedirectPath = (req, projectId) => {
  return req.body?.from === "dashboard" ? "/dashboard" : `/project/${projectId}`
}

const processVolunteerSignup = async (req, res, next) => {
  const projectId = req.params.projectId

  if (!isValidId(projectId)) {
    return next(createNotFoundError())
  }

  const projectDetails = await getProjectDetails(projectId)

  if (!projectDetails) {
    return next(createNotFoundError())
  }

  await addVolunteer(req.session.user.user_id, projectId)

  req.flash("success", `You are now volunteering for "${projectDetails.title}".`)
  res.redirect(`/project/${projectId}`)
}

const processVolunteerRemoval = async (req, res, next) => {
  const projectId = req.params.projectId

  if (!isValidId(projectId)) {
    return next(createNotFoundError())
  }

  const projectDetails = await getProjectDetails(projectId)

  if (!projectDetails) {
    return next(createNotFoundError())
  }

  await removeVolunteer(req.session.user.user_id, projectId)

  req.flash("success", `You are no longer volunteering for "${projectDetails.title}".`)
  res.redirect(getRedirectPath(req, projectId))
}

export { processVolunteerSignup, processVolunteerRemoval }

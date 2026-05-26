const User = require('./User')
const Template = require('./Template')
const Project = require('./Project')
const VerificationCode = require('./VerificationCode')

// Associations
User.hasMany(Project, { foreignKey: 'userId', as: 'projects' })
Project.belongsTo(User, { foreignKey: 'userId' })

User.hasMany(Template, { foreignKey: 'userId', as: 'templates' })
Template.belongsTo(User, { foreignKey: 'userId' })

module.exports = {
  User,
  Template,
  Project,
  VerificationCode
}

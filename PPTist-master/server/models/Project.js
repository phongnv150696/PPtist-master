const { DataTypes } = require('sequelize')
const sequelize = require('../db')

const Project = sequelize.define('Project', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  title: {
    type: DataTypes.STRING,
    defaultValue: 'Untitled'
  },
  viewportSize: {
    type: DataTypes.INTEGER,
    defaultValue: 1000
  },
  viewportRatio: {
    type: DataTypes.FLOAT,
    defaultValue: 0.5625
  },
  theme: {
    type: DataTypes.JSONB,
    allowNull: false
  },
  slides: {
    type: DataTypes.JSONB,
    allowNull: false
  }
}, {
  timestamps: true // Tự động tạo createdAt và updatedAt
})

module.exports = Project

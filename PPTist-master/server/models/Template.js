const { DataTypes } = require('sequelize')
const sequelize = require('../db')

const Template = sequelize.define('Template', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  cover: {
    type: DataTypes.TEXT, // Lưu ảnh dạng base64 hoặc URL
    allowNull: true
  },
  theme: {
    type: DataTypes.JSONB,
    allowNull: false
  },
  slides: {
    type: DataTypes.JSONB,
    allowNull: false
  },
  viewportSize: {
    type: DataTypes.INTEGER,
    defaultValue: 1000
  },
  viewportRatio: {
    type: DataTypes.FLOAT,
    defaultValue: 0.5625
  }
}, {
  timestamps: true
})

module.exports = Template

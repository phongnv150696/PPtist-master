const Template = require('./models/Template')
const sequelize = require('./db')

async function checkSlideTypes() {
  try {
    const template = await Template.findOne({
      where: { name: 'test7' }
    })

    if (!template) {
      console.log('Template "test7" not found.')
      return
    }

    console.log(`Template: ${template.name}`)
    console.log(`Total Slides: ${template.slides.length}`)
    
    template.slides.forEach((slide, index) => {
      console.log(`Slide ${index + 1}: type="${slide.type || 'no-type'}"`)
    })

  }
  catch (error) {
    console.error('Error:', error)
  }
  finally {
    await sequelize.close()
  }
}

checkSlideTypes()

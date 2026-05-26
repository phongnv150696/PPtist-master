import fs from 'fs';
const path = 'c:/Users/Admin/Downloads/PPTist-master/PPTist-master/src/views/Editor/AIPPTDialog.vue';
let content = fs.readFileSync(path, 'utf8');
const index = content.indexOf('</script>');
content = content.substring(0, index + 9) + '\n\n<style lang="scss" scoped>\n@import "./AIPPTDialog.scss";\n</style>\n';
fs.writeFileSync(path, content);
console.log('Truncated successfully.');

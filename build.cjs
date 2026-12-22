// node build.cjs — offline HTML, no dependencies.
const fs = require('node:fs');
const read = path => fs.readFileSync(path, 'utf8');
const html = read('indexdev.html')
  .replace('<link rel="stylesheet" href="css/style.css">', () => '<style>'+read('css/style.css')+'</style>')
  .replace(/<script src="(js\/[\w.-]+)"\s*><\/script>/g, (_,path) => '<script>\n'+read(path)+'\n</script>');
fs.writeFileSync('index.html', html);

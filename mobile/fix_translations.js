const fs = require('fs');
const glob = require('glob');

const files = fs.readdirSync('./i18n/translations').filter(f => f.endsWith('.ts'));

files.forEach(file => {
  const path = `./i18n/translations/${file}`;
  let content = fs.readFileSync(path, 'utf8');

  // Replace Hex codes with generic English strings, or we can use the actual language strings if we can guess it.
  if (file === 'fr.ts') {
    content = content.replace(/error: \'.*?\'/, "error: 'Erreur'");
    content = content.replace(/success: \'.*?\'/, "success: 'Succès'");
    content = content.replace(/info: \'.*?\'/, "info: 'Info'");
  } else if (file === 'es.ts') {
    content = content.replace(/error: \'.*?\'/, "error: 'Error'");
    content = content.replace(/success: \'.*?\'/, "success: 'Éxito'");
    content = content.replace(/info: \'.*?\'/, "info: 'Info'");
  } else if (file === 'nl.ts') {
    content = content.replace(/error: \'.*?\'/, "error: 'Fout'");
    content = content.replace(/success: \'.*?\'/, "success: 'Succes'");
    content = content.replace(/info: \'.*?\'/, "info: 'Informatie'");
  } else if (file === 'pt_BR.ts') {
    content = content.replace(/error: \'.*?\'/, "error: 'Erro'");
    content = content.replace(/success: \'.*?\'/, "success: 'Sucesso'");
    content = content.replace(/info: \'.*?\'/, "info: 'Informação'");
  } else {
    content = content.replace(/error: \'.*?\'/, "error: 'Error'");
    content = content.replace(/success: \'.*?\'/, "success: 'Success'");
    content = content.replace(/info: \'.*?\'/, "info: 'Info'");
  }

  fs.writeFileSync(path, content, 'utf8');
});

console.log("Fixed translations");

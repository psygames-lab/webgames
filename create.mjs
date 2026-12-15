import {cpSync,existsSync,readFileSync,writeFileSync} from 'node:fs'
const [stack,id]=process.argv.slice(2)
if (!['canvas-2d','phaser','three'].includes(stack) || !/^[a-z][a-z0-9-]+$/.test(id??''))
  throw Error('Usage: npm run new -- canvas-2d|phaser|three game-id')
const folder='games/'+id
if(existsSync(folder))throw Error('This game already exists')
cpSync('templates/'+stack,folder,{recursive:true})
for(const file of ['index.html','main.ts']){
  const path=folder+'/'+file
  writeFileSync(path,readFileSync(path,'utf8').replaceAll('relay-'+stack,id).replaceAll('Signal Relay',id.split('-').map(word=>word[0].toUpperCase()+word.slice(1)).join(' ')))
}
console.log('Created '+folder+'. Run npm run dev and open /'+folder+'/')

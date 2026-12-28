// Confere se AGENTS.md, PROGRESS.md, as skills e as pontes estão coerentes.
// Uso: node .ai/check.mjs            confere
//      node .ai/check.mjs --bridges   recria as pontes antes de conferir
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const ler = (...p) => readFileSync(join(raiz, ...p), 'utf8').replace(/\r\n/g, '\n')
const linhas = (texto) => texto.trimEnd().split('\n').length
const pastas = (...p) =>
  existsSync(join(raiz, ...p))
    ? readdirSync(join(raiz, ...p), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
    : []

const erros = []
const skills = pastas('.ai', 'skills')

function ponte(nome) {
  const frontmatter = ler('.ai', 'skills', nome, 'SKILL.md').match(/^---\n[\s\S]*?\n---\n/)?.[0]
  if (!frontmatter) return null
  return `${frontmatter}
Leia \`.ai/skills/${nome}/SKILL.md\` por inteiro, a partir da raiz do projeto, e siga as instruções.

Argumentos do usuário: $ARGUMENTS
`
}

for (const nome of skills) {
  if (!existsSync(join(raiz, '.ai', 'skills', nome, 'SKILL.md'))) {
    erros.push(`.ai/skills/${nome} não tem SKILL.md`)
    continue
  }
  const esperada = ponte(nome)
  if (!esperada) {
    erros.push(`.ai/skills/${nome}/SKILL.md não tem frontmatter`)
    continue
  }
  if (!new RegExp(`^name: ${nome}$`, 'm').test(esperada)) erros.push(`${nome}: o campo name difere da pasta`)
  if (!/^description: \S/m.test(esperada)) erros.push(`${nome}: falta description`)
  if (process.argv.includes('--bridges')) {
    mkdirSync(join(raiz, '.claude', 'skills', nome), { recursive: true })
    writeFileSync(join(raiz, '.claude', 'skills', nome, 'SKILL.md'), esperada)
  }
  if (!existsSync(join(raiz, '.claude', 'skills', nome, 'SKILL.md'))) erros.push(`${nome}: falta a ponte em .claude/skills`)
  else if (ler('.claude', 'skills', nome, 'SKILL.md') !== esperada) erros.push(`${nome}: ponte desatualizada, rode com --bridges`)
  if (!ler('AGENTS.md').includes(`| \`${nome}\` |`)) erros.push(`${nome}: não está na tabela do AGENTS.md`)
}
for (const nome of pastas('.claude', 'skills')) if (!skills.includes(nome)) erros.push(`ponte sem skill: ${nome}`)

if (linhas(ler('AGENTS.md')) > 100) erros.push(`AGENTS.md tem ${linhas(ler('AGENTS.md'))} linhas, o limite é 100`)
if (linhas(ler('PROGRESS.md')) > 120) erros.push(`PROGRESS.md tem ${linhas(ler('PROGRESS.md'))} linhas, o limite é 120`)
for (const arquivo of ['CLAUDE.md', '.claude/CLAUDE.md', 'CLAUDE.local.md'])
  if (existsSync(join(raiz, arquivo))) erros.push(`${arquivo} existe e impede o Claude Code de ler o AGENTS.md`)

if (erros.length) {
  console.error(erros.map((e) => `- ${e}`).join('\n'))
  process.exit(1)
}
console.log(`Estrutura correta: ${skills.length} skills, AGENTS.md com ${linhas(ler('AGENTS.md'))} linhas.`)

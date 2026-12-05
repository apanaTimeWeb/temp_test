// RESPONSIBILITY: Host-side static source inventory and WET/ownership audit; never runs migrations or APIs.
// FLOW: Inspect actual syntax, owner paths, imports, relations and migration targets, then emit evidence.
import {readFileSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const ts=createRequire(import.meta.url)('typescript');
const posix=path.posix;
const sourcePrefix='backend/src/';
const slash=s=>s.replaceAll('\\','/');
const leafOf=p=>p.match(/^backend\/src\/backend-([^/]+)\/\1-modules\/([^/]+)\/([^/]+)\//)?.[0]??null;
const ownerOf=p=>p.match(/^backend\/src\/core\/[^/]+\//)?.[0]??leafOf(p);
const parsed=(p,s)=>ts.createSourceFile(p,s,ts.ScriptTarget.Latest,true,p.endsWith('.mjs')?ts.ScriptKind.JS:ts.ScriptKind.TS);
const classify=(ast,s)=>{
  if(/^\s*(?:\/\/|\/\*|\*)[^\n]*STRUCTURAL_(?:SCAFFOLD|RESERVATION)_ONLY/m.test(s))return 'reserved';
  if(!ast.statements.length)return 'comments-or-empty';
  if(ast.statements.every(n=>ts.isImportDeclaration(n)||ts.isExportDeclaration(n)||ts.isInterfaceDeclaration(n)||ts.isTypeAliasDeclaration(n)||n.modifiers?.some(m=>m.kind===ts.SyntaxKind.DeclareKeyword)))return 'contract-only';
  return 'source-present';
};
// Include literal import(), require(), import-equals and import type expressions in boundary checks.
const imports=ast=>{const out=new Set();const add=n=>{if(n&&ts.isStringLiteralLike(n))out.add(n.text);};function visit(n){
  if(ts.isImportDeclaration(n)||ts.isExportDeclaration(n))add(n.moduleSpecifier);
  else if(ts.isImportEqualsDeclaration(n)&&ts.isExternalModuleReference(n.moduleReference))add(n.moduleReference.expression);
  else if(ts.isImportTypeNode(n)&&ts.isLiteralTypeNode(n.argument))add(n.argument.literal);
  else if(ts.isCallExpression(n)&&(n.expression.kind===ts.SyntaxKind.ImportKeyword||(ts.isIdentifier(n.expression)&&n.expression.text==='require'))&&n.arguments.length===1)add(n.arguments[0]);
  ts.forEachChild(n,visit);
}visit(ast);return [...out];};
const target=(p,s)=>s.startsWith('@/')?sourcePrefix+s.slice(2):s.startsWith('.')?posix.normalize(posix.join(posix.dirname(p),s)):null;
const decorators=n=>ts.canHaveDecorators(n)?ts.getDecorators(n)??[]:[];
const calls=(n,name)=>decorators(n).map(d=>d.expression).filter(e=>ts.isCallExpression(e)&&e.expression.getText()===name);
const literal=e=>e&&ts.isStringLiteralLike(e)?e.text:null;
const property=(node,key)=>ts.isObjectLiteralExpression(node)?node.properties.find(p=>ts.isPropertyAssignment(p)&&p.name.getText().replace(/^['"]|['"]$/g,'')===key)?.initializer:undefined;
const isRegistry=p=>/\/(?:schema|master(?:-superadmin)?-schema|tenant-schema)\.registry\.ts$/.test(p);
const sourceCandidates=dest=>[dest,dest.replace(/\.js$/,'.ts'),dest.replace(/\.mjs$/,'.mts'),dest+'.ts',dest+'/index.ts'];
export function auditSource(sources,registry,knownFiles=new Set(sources.keys())){
  const issues=[],inventory=[],definitions=new Map(),created=new Map(),classes=new Map(),phys=new Map();
  const active=registry.implementedOwnershipOverlay?.tables??[],conditional=registry.conditionalOwnershipOverlay?.tables??[],owners=[...active,...conditional];
  const issue=(kind,file,detail)=>issues.push({kind,file,detail});
  for(const row of owners){if(classes.has(row.className)||phys.has(row.physical))issue('DUPLICATE_OWNER',row.entity,row.physical);classes.set(row.className,row);phys.set(row.physical,row);}
  const conditionals=new Set(conditional.map(row=>row.className));
  const conditionalPaths=new Set(conditional.flatMap(row=>[row.entity,row.migration]).filter(Boolean));
  const conditionalMigrationClasses=new Set();
  for(const file of conditionalPaths){if(!/\/\d{13}-[^/]+\.ts$/.test(file)||!sources.has(file))continue;for(const n of parsed(file,sources.get(file)).statements)if(ts.isClassDeclaration(n)&&n.name)conditionalMigrationClasses.add(n.name.text);}
  for(const [file,source] of sources){
    if(!file.startsWith(sourcePrefix)||!/\.(?:ts|mjs)$/.test(file))continue;
    const ast=parsed(file,source),state=classify(ast,source);inventory.push({file,state,lines:source.split(/\r?\n/).length});
    for(const d of ast.parseDiagnostics??[])issue('SYNTAX_DIAGNOSTIC',file,ts.flattenDiagnosticMessageText(d.messageText,' '));
    const leaf=leafOf(file),roleCore=/^backend\/src\/backend-[^/]+\/[^/]+-core\//.test(file);
    if(roleCore&&/\.(?:entity|repository|dto|domain)\.ts$/.test(file))issue('ROLE_CORE_BUSINESS_ARTIFACT',file,'Rule 2');
    if(/^backend\/src\/backend-[^/]+\/[^/]+-modules\/[^/]+\/[^/]+\.(?:entity|repository|service|controller|dto|domain|mapper)\.ts$/.test(file))issue('DOMAIN_ROOT_BUSINESS_ARTIFACT',file,'Rule 0A');
    for(const specifier of imports(ast)){
      const dest=target(file,specifier);if(!dest)continue;
      const sibling=leafOf(dest);if(leaf&&sibling&&leaf!==sibling)issue('CROSS_SUBMODULE_IMPORT',file,specifier);
      if(!dest.startsWith(sourcePrefix)||dest.includes('/dist/'))continue;
      const candidates=sourceCandidates(dest);
      if(isRegistry(file)&&candidates.some(p=>conditionalPaths.has(p)))issue('CONDITIONAL_SOURCE_IMPORTED',file,specifier);
      if(!candidates.some(p=>knownFiles.has(p)))issue('UNRESOLVED_SOURCE_IMPORT',file,specifier);
    }
    for(const n of ast.statements){if(!ts.isClassDeclaration(n))continue;
      const entity=calls(n,'Entity')[0];if(!entity)continue;
      const className=n.name?.text,table=literal(entity.arguments[0]),row=classes.get(className);
      if(!table||!row||row.entity!==file||row.physical!==table){issue('UNREGISTERED_OR_MISPLACED_ENTITY',file,`${className??'?'}:${table??'?'}`);continue;}
      if(definitions.has(table))issue('DUPLICATE_ENTITY',file,table);definitions.set(table,file);
      for(const member of n.members){for(const rel of [...calls(member,'ManyToOne'),...calls(member,'OneToOne')]){
        const ref=literal(rel.arguments[0]);const owner=classes.get(ref);
        if(!owner||owner.db!==row.db)issue('UNVERIFIED_OR_CROSS_DB_RELATION',file,`${table}->${ref??'nonliteral'}`);
        const joins=calls(member,'JoinColumn');
        // OneToOne inverse-side relations need no FK; ManyToOne always owns its join.
        if(!joins.length){if(rel.expression.getText()==='ManyToOne')issue('MISSING_JOIN_COLUMN',file,ref??'nonliteral');continue;}
        for(const join of joins){const arg=join.arguments[0];const columns=arg&&ts.isArrayLiteralExpression(arg)?arg.elements:arg?[arg]:[];
          if(!columns.length)issue('MISSING_NAMED_FOREIGN_KEY',file,ref??'nonliteral');
          for(const col of columns){const fk=literal(property(col,'foreignKeyConstraintName'));if(!fk||!/^FK_[A-Za-z0-9_]+$/.test(fk))issue('MISSING_NAMED_FOREIGN_KEY',file,ref??'nonliteral');else if(Buffer.byteLength(fk)>63)issue('CONSTRAINT_NAME_TOO_LONG',file,fk);}
        }
      }}
    }
    if(isRegistry(file)){
      const identifiers=new Set();function visit(n){if(ts.isIdentifier(n))identifiers.add(n.text);ts.forEachChild(n,visit);}visit(ast);
      for(const className of conditionals)if(identifiers.has(className))issue('CONDITIONAL_ENTITY_REGISTERED',file,className);
      for(const className of conditionalMigrationClasses)if(identifiers.has(className))issue('CONDITIONAL_MIGRATION_REGISTERED',file,className);
    }
    if(/\/\d{13}-[^/]+\.ts$/.test(file)){
      const sql=source.replaceAll('\\"','"');const names=expression=>[...sql.matchAll(expression)].map(m=>m[1]);
      const creates=names(/CREATE TABLE\s+(?:public\.)?"?([a-z_][a-z_0-9]*)"?/gi),alters=names(/ALTER TABLE\s+(?:public\.)?"?([a-z_][a-z_0-9]*)"?/gi),refs=names(/REFERENCES\s+(?:public\.)?"?([a-z_][a-z_0-9]*)"?/gi);
      const indexTargets=names(/CREATE\s+(?:UNIQUE\s+)?INDEX\s+"?[A-Za-z0-9_]+"?\s+ON\s+(?:public\.)?"?([a-z_][a-z_0-9]*)"?/gi);
      const drops=names(/DROP TABLE\s+(?:IF EXISTS\s+)?(?:public\.)?"?([a-z_][a-z_0-9]*)"?/gi);
      const touched=[...new Set([...creates,...alters,...indexTargets,...drops])];const dbs=new Set(touched.map(t=>phys.get(t)?.db));
      for(const t of touched){const row=phys.get(t);if(!row||ownerOf(row.entity)!==ownerOf(file))issue('MIGRATION_OWNER_MISMATCH',file,t);}
      for(const t of creates){if(created.has(t))issue('DUPLICATE_CREATE_TABLE',file,t);created.set(t,file);}
      for(const ref of refs)if(!phys.has(ref)||dbs.size!==1||!dbs.has(phys.get(ref).db))issue('MIGRATION_FK_BOUNDARY',file,ref);
      for(const n of names(/["']((?:PK|FK|CHK|IDX|UQ)_[A-Za-z0-9_]+)["']/g))if(Buffer.byteLength(n)>63)issue('CONSTRAINT_NAME_TOO_LONG',file,n);
    }
  }
  for(const row of owners){if(!definitions.has(row.physical))issue('MISSING_OWNER_ENTITY',row.entity,row.physical);if(!created.has(row.physical))issue('MISSING_OWNER_CREATE_MIGRATION',row.entity,row.physical);}
  const counts={};for(const row of inventory)counts[row.state]=(counts[row.state]??0)+1;
  return {sourceFiles:inventory.length,counts,ownerRows:owners.length,issues,inventory};
}
function collect(root){const all=new Set(),sources=new Map();function walk(dir){for(const entry of readdirSync(dir,{withFileTypes:true})){const absolute=path.join(dir,entry.name);if(entry.isDirectory()){walk(absolute);continue;}if(!entry.isFile())continue;const key='backend/'+slash(path.relative(root,absolute));all.add(key);if(/\.(?:ts|mjs)$/.test(entry.name))sources.set(key,readFileSync(absolute,'utf8'));}}walk(path.join(root,'src'));return {all,sources};}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const root=fileURLToPath(new URL('../../../../',import.meta.url)),registry=JSON.parse(readFileSync(path.join(root,'database-architecture/data-architecture-registry.json'),'utf8'));
  const {all,sources}=collect(root),report=auditSource(sources,registry,all);const {inventory,...summary}=report;
  process.stdout.write(JSON.stringify(process.argv.includes('--details')?report:summary,null,2)+'\n');
  if(report.issues.length)process.exitCode=1;
}

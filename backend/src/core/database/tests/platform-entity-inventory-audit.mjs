// RESPONSIBILITY: Verify physical entity source inventory and explicit runtime registration without activating schema.
import {readFileSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const ts=createRequire(import.meta.url)('typescript');
const entityPath=p=>/^backend\/src\/(?:core|backend-superadmin\/superadmin-modules)\/.*\.entity\.ts$/.test(p);
const parse=(file,source)=>ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);
const literal=n=>n&&ts.isStringLiteralLike(n)?n.text:null;
const decorators=n=>ts.canHaveDecorators(n)?ts.getDecorators(n)??[]:[];
const registryPaths=['master-schema.registry.ts','master-superadmin-schema.registry.ts','tenant-schema.registry.ts'].map(f=>'backend/src/core/database/'+f);
const ownerDb={MASTER_CORE_ENTITIES:'MASTER_DB',MASTER_SUPERADMIN_ENTITIES:'MASTER_DB',TENANT_ENTITIES:'TENANT_DB'};
export function auditEntityInventory(sources,registry){
 const issues=[],inventory=[],byTable=new Map(),byClass=new Map(),registered=new Map();
 const add=(kind,file,detail)=>issues.push({kind,file,detail});
 const active=registry.implementedOwnershipOverlay?.tables??[],conditional=registry.conditionalOwnershipOverlay?.tables??[];
 const owners=new Map(),ownerClasses=new Set();
 for(const [rows,state] of [[active,'registered'],[conditional,'conditional']])for(const row of rows){
  if(owners.has(row.physical)||ownerClasses.has(row.className))add('DUPLICATE_OWNER',row.entity,row.physical);
  owners.set(row.physical,{...row,state});ownerClasses.add(row.className);
 }
 for(const [file,source] of sources){if(!entityPath(file))continue;
  const ast=parse(file,source);for(const d of ast.parseDiagnostics)add('SYNTAX_DIAGNOSTIC',file,ts.flattenDiagnosticMessageText(d.messageText,' '));
  const classes=ast.statements.filter(ts.isClassDeclaration);let count=0;
  for(const n of classes){const d=decorators(n).map(x=>x.expression).find(x=>ts.isCallExpression(x)&&x.expression.getText(ast)==='Entity');if(!d)continue;count++;
   const table=literal(d.arguments[0]),className=n.name?.text;
   if(!table||!className){add('UNSUPPORTED_ENTITY_DECLARATION',file,'Entity table and class must be explicit');continue;}
   if(byTable.has(table))add('DUPLICATE_TABLE_SOURCE',file,table);if(byClass.has(className))add('DUPLICATE_CLASS_SOURCE',file,className);
   byTable.set(table,file);byClass.set(className,file);
   const owner=owners.get(table);if(!owner||owner.entity!==file||owner.className!==className)add('ENTITY_OWNER_MISMATCH',file,table);
   inventory.push({file,table,className,state:owner?.state??'unmapped'});
  }
  if(!count){const base=classes.some(n=>n.modifiers?.some(m=>m.kind===ts.SyntaxKind.AbstractKeyword));const reserved=!ast.statements.length&&/STRUCTURAL_(?:RESERVATION|SCAFFOLD)_ONLY/.test(source);inventory.push({file,state:base?'abstract-base':reserved?'reservation':'unclassified'});if(!base&&!reserved)add('UNCLASSIFIED_ENTITY_PATH',file,'Not a decorated entity, abstract base or explicit reservation');}
 }
 for(const row of owners.values())if(byTable.get(row.physical)!==row.entity||byClass.get(row.className)!==row.entity)add('OWNER_SOURCE_MISSING',row.entity,row.physical);
 for(const file of registryPaths){const source=sources.get(file);if(source===undefined){add('REGISTRATION_SOURCE_MISSING',file,'Explicit registry unavailable');continue;}
  const ast=parse(file,source),aliases=new Map();for(const n of ast.statements)if(ts.isImportDeclaration(n)){const named=n.importClause?.namedBindings;if(named&&ts.isNamedImports(named))for(const s of named.elements){const spec=literal(n.moduleSpecifier);const imported=s.propertyName?.text??s.name.text;const target=spec?.startsWith('.')?path.posix.normalize(path.posix.join(path.posix.dirname(file),spec)).replace(/\.js$/,'.ts'):null;aliases.set(s.name.text,{imported,target});}}
  for(const n of ast.statements)if(ts.isVariableStatement(n))for(const d of n.declarationList.declarations){const name=d.name.getText(ast);if(!Object.hasOwn(ownerDb,name))continue;
   if(!d.initializer||!ts.isArrayLiteralExpression(d.initializer)){add('UNVERIFIED_REGISTRATION_ARRAY',file,name);continue;}
   for(const e of d.initializer.elements){const found=ts.isIdentifier(e)?aliases.get(e.text):null;if(!found){add('UNVERIFIED_REGISTRATION_ENTRY',file,e.getText(ast));continue;}const {imported,target}=found;const records=registered.get(imported)??[];records.push({db:ownerDb[name],file,target});registered.set(imported,records);}
  }
 }
 for(const row of owners.values()){const entries=registered.get(row.className)??[];if(row.state==='conditional'&&entries.length)add('CONDITIONAL_ENTITY_ACTIVATED',row.entity,row.className);if(row.state==='registered'&&(entries.length!==1||entries[0].db!==row.db||entries[0].target!==row.entity))add('ACTIVE_REGISTRATION_MISMATCH',row.entity,row.className);}
 for(const [name,entries] of registered)if(!ownerClasses.has(name))add('UNOWNED_REGISTRATION',entries[0].file,name);
 return {entityPaths:inventory.length,decorated:inventory.filter(x=>x.table).length,registeredOwners:active.length,conditionalOwners:conditional.length,inventory,issues};
}
function collect(root){const result=new Map();function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(e.isFile()){const k='backend/'+path.relative(root,p).replaceAll('\\','/');if(entityPath(k)||registryPaths.includes(k))result.set(k,readFileSync(p,'utf8'));}}}walk(path.join(root,'src'));return result;}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){const root=fileURLToPath(new URL('../../../../',import.meta.url));const registry=JSON.parse(readFileSync(path.join(root,'database-architecture/data-architecture-registry.json'),'utf8'));const result=auditEntityInventory(collect(root),registry);process.stdout.write(JSON.stringify(result,null,2)+'\n');if(result.issues.length)process.exitCode=1;}

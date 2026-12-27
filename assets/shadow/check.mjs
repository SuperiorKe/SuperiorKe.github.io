// Run with Node 24 from the pinned browser repository root.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const {renderMarkup}=await import(pathToFileURL(process.cwd()+'/src/content/markup.ts'));
const marks=[],render=x=>renderMarkup(x,id=>id==='e1'?'<Save>':undefined,m=>marks.push(m));
assert.match(render('[[circle:e1]]'),/&lt;Save&gt;/);
assert.deepEqual(marks,[{kind:'circle',id:'e1'}]);
assert.equal(render('[[highlight:e99]]'),'');
assert.equal(render('[[circle:e1'),'');
assert.equal(marks.length,1);
assert.doesNotMatch(render('<script>alert(1)</script>'),/<script>/);
console.log('Passed known target, escaped label, unknown target, partial marker and escaped message checks.');

// After npm run build. Voice IDs are stable only for this exact ordering.
import {bank} from '../build/packages/learning-engine/contexts.js';
import {corpus} from '../build/packages/learning-engine/course.js';
const texts=[...corpus.course.slice(3000).map(a=>a[0]),...bank.roles.flatMap(a=>a.slice(1))];
process.stdout.write(JSON.stringify(texts));

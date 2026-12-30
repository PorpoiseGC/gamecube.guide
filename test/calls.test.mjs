import test from 'node:test';
import assert from 'node:assert/strict';
import { linkCalls } from '../scripts/calls.mjs';

const calls = new Map([['draw', '#draw'], ['Model::rotate', '#model-rotate'], ['Saved::new', '#saved-new'], ['log!', '#log']]);
test('links functions, methods and macros', () => {
  assert.equal(linkCalls('draw(ROCK.rotate(2));', calls), '<a href="#draw">draw</a>(ROCK.<a href="#model-rotate">rotate</a>(2));');
  assert.equal(linkCalls('<span class="hljs-built_in">log!</span>(x)', calls), '<span class="hljs-built_in"><a href="#log">log!</a></span>(x)');
});
test('leaves other names alone', () => {
  for (const code of ['String::new()', 'fn draw(&self)', 'self.rotate()', '<span class="hljs-comment">// draw(x)</span>', '<span class="hljs-string">"draw(x)"</span>', 'let draw = 2;']) assert.equal(linkCalls(code, calls), code);
});
test('does not choose between two types with the same method', () => assert.equal(linkCalls('x.rotate(1)', new Map([...calls, ['Image::rotate', '#image']])), 'x.rotate(1)'));

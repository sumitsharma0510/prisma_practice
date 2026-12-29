import test from 'node:test'
import assert from 'node:assert/strict'
import {execSync } from 'node:child_process';



test('DATABASE_URL IS SET AND POINTS TO POSTGRESSQL', () => {
         assert.ok(process.env.DATABASE_URL,'DATABASE_URL Must be set');
         assert.match(process.env.DATABASE_URL, /^postgres(ql)?:\/\//)

    }); 

test('All Prisma migration  are applied and healthy', () => {
     execSync('npx prisma migrate status',{stdio:'inherit'});
    });

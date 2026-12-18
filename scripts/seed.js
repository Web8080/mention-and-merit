const {createDb}=require('../src/db'); const {seed}=require('../src/seed'); console.log(seed(createDb()));

const {z} = require('zod')


const envSchema = z.object({
    NODE_ENV: z.enum(['PRODUCTION','TEST','DEVELOPMENT']).default('DEVELOPMENT'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_URL:z.string().min(1),
})



async function check(rawInput,label) {

    const parsed = envSchema.safeParse(rawInput);

    if(!parsed.success){
         console.log(`
            [${label}] BLOCKED BY ZOD ->`,
        parsed.error.issues.map((i)=> `${i.path.join('.')}:${i.message}`));
        return;
    }

    const {NODE_ENV, PORT, DATABASE_URL} = parsed.data;
    console.log(`[${label} Success By Zod -> ]`,parsed.data);
    
}




 function main(){
    
     check({NODE_ENV:'production',PORT:'5000',URL:123}, 'false check');

     check({NODE_ENV:'',PORT:'0000',URL:123}, 'false check 2');

     check({NODE_ENV:'gfwuygfg',PORT:'',URL:'postgres://local'}, 'false check 3');

     check({NODE_ENV:'PRODUCTION',PORT:'5000', DATABASE_URL:'postgres://local'}, 'final correct check');

     check({ DATABASE_URL: 'postgres://local' }, 'defaults check');
}


main()
// .catch((err)=>{
//     console.error(err)
// });

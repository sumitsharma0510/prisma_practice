const { PrismaClient }  = require('@prisma/client')

const prisma = new PrismaClient();


const main = async ()=>{

//     // single insert
    
//     // const user = await prisma.user.create({
//     //     data:{
//     //         name:"jk",
//     //         email:"jk@gmail.com"
//     //     }
//     // })
//     // console.log(user);


    
//     // multiple user

//     // const user = await prisma.user.createMany({
//     //     data:[
//     //         {name:"", email:"kl@gmail.com"},
//     //         {name:"", email:"kg@gmail.com"},
//     //     ]    
//     // })
//     // console.log(user);


//     // Retrival of all users
//     // const users = await prisma.user.findMany()
//     // console.log(users)

    // retrival of an single user
    const user = await prisma.user.findUnique({
        where:{email:'lk@gmail.com'},
        include:{book:true}

    })

    console.log(user)

//     // finding any key inside database
//     // const user = await prisma.user.findMany({
//     //     where:{name:'lk advani'}
//     // })

//     // console.log(user)


//     // updation of single entity require unique field
//     // const Updateduser  = await prisma.user.update({
//     //     where:{id:3},
//     //     data :{name:'dlk'},
//     // })

//     // console.log(Updateduser)

//     // const Updateduser  = await prisma.user.updateMany({
//     //     where:{name:'dlk'},
//     //     data :{email:'mines@gmail.com'},
//     // })

//     // console.log(Updateduser)

//     // const deletedUser = await prisma.user.delete({
//     //     where:{id:3}
//     // })

//     // console.log(deletedUser);

//     const deleteMany = await prisma.user.deleteMany({
//         where:{
//          OR:    [{id:5}, {id:6}]
//         }
//     });

//     console.log(deleteMany)
}




main()
.catch((e)=>
    console.error(e)
)
.finally(async() =>{
    await prisma.$disconnect();
})

// const {PrismaClient} = require('@prisma/client')

// const prisma = new PrismaClient()


// const main = async () =>{

    // const createUser = await prisma.book.create({
    //     data:{
    //         name:"red rose",
    //         author:"k",
    //         Type: 'shipped',
    //         pages: 700
    //     }
    // })
    // console.log(createUser);

    

    // const createMultiple = await prisma.book.createMany({
    //     data:[
    //         { 
    //         name:"flying car",
    //         author:"x",
    //         pages:100,
    //         Type:"canceled",
    //         UserId: 2
    //         },
    //         { 
    //         name:"100 100",
    //         author:"vk",
    //         pages:87,
    //         Type:"pending",
    //         UserId: 2
    //         },
    //         { 
    //         name:"wc2027",
    //         author:"in",
    //         pages:1000,
    //         Type:"pending",
    //         UserId:4
    //         },
    //     ]
    // })
    // console.log(createMultiple);


    // const read = await prisma.book.findMany({})
    // console.log(read)

    // const find = await prisma.book.findUnique({
    //     where:{id:8},
    //     include:{user:true}
    // })

    // console.log(find)

    // const update = await prisma.book.update({
    //     where:{id:3},
    //     data:{pages:300}
    // })
    // console.log(update)

    // const updateMultiple = await prisma.book.updateMany({
    //     where:{
    //         OR: [{id:5},{id:6}]
    //     },
    //     data:{
    //         Type:"shipped"
    //     }
    // })

    // console.log(updateMultiple)






    // const deleteone = await prisma.book.delete({
    //     where:{id:2}
    // })
    // console.log(deleteone)

    // const deleteMultiple = await prisma.book.deleteMany({
    //     where:{
    //         OR: [{id:1},{id:3}]
    //     }
    // })

    // console.log(deleteMultiple)

// }



// main()
// .catch((e)=> console.error(e))
// .finally(async ()=>{
//     await prisma.$disconnect()
// })

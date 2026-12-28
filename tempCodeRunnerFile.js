 const createUser = await prisma.book.create({
        data:{
            name:"red rose",
            author:"k",
            Type: 'shipped',
            pages: 700
        }
    })
    console.log(createUser);
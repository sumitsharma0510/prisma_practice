const { prisma } = require('./db')

async function main() {

    await prisma.order.deleteMany();
    await prisma.product.deleteMany();
    await prisma.user.deleteMany();

    console.log("SEED 1:- USERS AND PRODUCTS/n")

    const users = await prisma.user.createManyAndReturn({
        data: [
            {
                email: 'rohan@shop.com',
                name: 'rohan',
                passwordHash: 'hashed_pw_1',
                role: 'CUSTOMER'
            },
            {
                email: 'meera@shop.com',
                name: 'meera',
                passwordHash: 'hashed_pw_2',
                role: 'ADMIN'
            },
            {
                email: 'ss@shop.com',
                name: 'ss',
                passwordHash: 'hashed_pw_2',
                role: 'CUSTOMER'
            }
        ]
    })

    const rohan = users.find((d) => d.email === 'rohan@shop.com');
    const meera = users.find((d) => d.email === 'meera@shop.com');
    const ss = users.find((d) => d.email === 'ss@shop.com');


    // console.log(rohan);
    // console.log(meera);


    const laptop = await prisma.product.create({
        data: {
            sku: 'LAP-16',
            name: 'Dev-Laptop',
            price: '1200.50',
            stock: 5
        }
    });

    const order = await prisma.order.create({
        data: {
            status: 'PAID',
            totalAmount: '1200.50',
            buyerId: rohan.id,
            reviewerId: meera.id,
            items: {
                create: [{
                    productId: laptop.id,
                    quantity: 1,
                    unitPrice: '1200.50'
                },
                ],
            },
        },
        include: { items: true },
    });

    

    console.log("order created: ", order);

    console.log("\n--- 3. TEST @@unique([orderId, productId]) -> EXPECT P2002 ---");
    try {
        const orderitem = await prisma.orderItem.create({
            data: {
                orderId: 7,
                productId: laptop.id,
                quantity: 1,
                unitPrice: '1200.50'

            }
        })

        // console.log(orderitem);
    } catch (err) {
        console.log("Blocked duplicate line item! Code:", err.code, "| Meta:", err.meta);

    }

    // console.log("\n--- 4. TEST onDelete: Restrict ON BUYER -> EXPECT P2003 ---");
    // try{
    //     await prisma.user.delete({
    //         where:{email:'rohan@shop.com'}
    //     })

    // }catch(err){
    //     console.log("Blocked deleting buyer Rohan! Code:", err.code, "| Meta:", err.meta);
    // }

    console.log("/n---5. TEST OnDelete On Users onDelete: SetNull ON REVIEWER MEERA")
    
    await prisma.user.delete({
        where:{id:meera.id},
    });

    console.log('deleted Meera!')

    const orderAfterDeletion = await prisma.order.findUnique({
        where:{id:order.id},
        select:{id:true,buyerId:true,reviewerId:true}
    })

    console.log("Order after Meera deleted (reviewerId should be null):",orderAfterDeletion);

    console.log("/n ---6. TEST onDelete: Restrict ON PRODUCT -> EXPECT P2003 ---");

    try{
        await prisma.product.delete({
            where:{id:laptop.id}
    });
        
    }catch(err){
        console.error('Blocked deleting laptop! err code : ',err.code,'|meta:',err.meta)
      } 
    
    console.log("\n ----7 TEST CASCADE Effect")

    await prisma.order.delete({
        where:{id:order.id},
    });

    const remaningItems = await prisma.orderItem.count();
    console.log("REMAINING Items after deletion: ",remaningItems);


    await prisma.product.delete({
        where:{id:laptop.id}
    });

    console.log("Dev-Laptop deleted cleanly now that order_items is empty!");
}

main()
    .catch((err) => {
        console.error(err);
    })
    .finally(async () => {
        await prisma.$disconnect();
    })
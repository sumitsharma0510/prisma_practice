const {z} = require('zod');
const { prisma } = require('./db')

console.log('step-1')

async function buyProductNaive(buyerId, productId, qty, label) {

    const product = await prisma.product.findUnique({
        where: { id: productId },
    });
    console.log(`[${label}] saw stock = ${product.stock}`);

    if (product.stock < qty) {
        console.log('out of stock!');
        return;
    }

    await new Promise((resolve) => setTimeout(resolve, 50))


    await prisma.product.update({
        where: { id: productId },
        data: { stock: { decrement: qty } }
    });

    const order = await prisma.order.create({
        data: {
            status: 'PAID',
            totalAmount: product.price.mul(qty),
            buyerId,
            items: {
                create: [
                    {
                        productId,
                        quantity: qty,
                        unitPrice: product.price
                    },
                ],
            },
        },
    });
    console.log(`[${label}] SUCCESS -> created Order #${order.id}`);

}


async function buyProductAtomic(buyerId, productId, qty, label) {

    try {

        const order = await prisma.$transaction(async (tx) => {

            const updated = await tx.product.updateMany({
                where: {
                    id: productId,
                    stock: { gte: qty }
                },
                data: {
                    stock: { decrement: qty }
                }
            });

            if (updated.count === 0) {
                throw new Error('OUT OF STOCK')
            }

            await new Promise((resolve) => setTimeout(resolve, 50));

            const product = await tx.product.findUniqueOrThrow({
                where: { id: productId }
            });


            return tx.order.create({
                data: {

                    status: 'PAID',
                    totalAmount: product.price.mul(qty),
                    buyerId,
                    items: {
                        create: [
                            {
                                productId,
                                quantity: qty,
                                unitPrice: product.price
                            },
                        ],
                    },
                },
            });
        })
        console.log(`[${label}] SUCCESS -> created Order #${order.id}`);
    } catch (err) {
        if (err.message === 'OUT OF STOCK') {
            console.log(`[${label}] STOPPED cleanly: out of stock`);
            return;
        }
        throw err;
    }
}



async function buyProductOptimistic(buyerId, productId, qty, label) {
    try {

        const order = await prisma.$transaction(async (tx) => {


            const product = await tx.product.findUniqueOrThrow({ where: { id: productId } })


            await new Promise((r) => setTimeout(r, 50));

            const updated = await tx.product.updateMany({
                where: {
                    id: productId,
                    stock: { gte: qty },
                    version: product.version
                },
                data: {
                    stock: { decrement: qty },
                    version: { increment: 1 }
                }
            });

            if (product.stock < qty) {
                throw new Error('OUT_OF_STOCK');
            }

            if (updated.count === 0) {
                throw new Error('VERSION CONFLICT');

            }
            return tx.order.create({
                data: {
                    status: 'PAID',
                    totalAmount: product.price.mul(qty),
                    buyerId,
                    items: {
                        create: [
                            {
                                productId,
                                quantity: qty,
                                unitPrice: product.price
                            },
                        ],
                    },
                },
            });
        });
        console.log(`[${label}] SUCCESS -> Order #${order.id}`);
    } catch (err) {
        console.error(err)
    }
}


const buyerOrderSchema = z.object({
    buyerId: z.int().positive(),
    productId: z.int().positive(),
    qty: z.int().positive(),
    note: z.string().trim().max(100).optional(),
});


async function buyProductWithZod(rawInput,label){
    const parsed = buyerOrderSchema.safeParse(rawInput);

    if(!parsed.success){
        console.log(`
            [${label}] BLOCKED BY ZOD ->`,
        parsed.error.issues.map((i)=> `${i.path.join('.')}:${i.message}`));
        return;
    }

    const {buyerId , productId , qty, note} = parsed.data;
    console.log(`[${label}] ZOD PASSED -> `, parsed.data);

    try{

    const order = await prisma.$transaction(async (tx)=>{
        const updated = await tx.product.updateMany({
            where:{
                id:productId,
                stock:{gte:qty}
            },
            data:{
                stock:{decrement:qty},
            }
        });

        if(updated.count === 0){
            throw new Error('OUT_OF_STOCK');
        }

        const product = await tx.product.findUniqueOrThrow({where:{id:productId}});

        return tx.order.create({
            data:{
                status:'PAID',
                totalAmount:product.price.mul(qty),
                buyerId,
                items:{
                    create:[
                        {
                            productId,
                            quantity:qty,
                            unitPrice:product.price
                        },
                    ],
                },
            },
        });
    });

    console.log(`[${label}] SUCCESS -> Order #${order.id} | TotalAmount: ${order.totalAmount}`+
        (note?`|note: "${note}"` : " "))


    }catch(err){
        console.log(`[${label}] BLOCKED BY PRISMA ->`, err.message);
    }
} 

async function main(params) {

    await prisma.order.deleteMany();
    await prisma.product.deleteMany();
    await prisma.user.deleteMany();


    const users = await prisma.user.createManyAndReturn({
        data: [
            {
                name: 'buyer1',
                email: 'buyer1@shop.com',
                passwordHash: 'pw1',
                role: 'CUSTOMER'
            },
            {
                name: 'buyer2',
                email: 'buyer2@shop.com',
                passwordHash: 'pw2',
                role: 'CUSTOMER'
            }
        ]
    })

    const buyer1 = users.find((u) => u.email === 'buyer1@shop.com');
    const buyer2 = users.find((u) => u.email === 'buyer2@shop.com');

    const gpu = await prisma.product.create({
        data: {
            sku: 'GPU-1',
            name: 'Limited GPU',
            price: '500.50',
            stock: 1 // only one remains
        },
    });

    console.log('\n firing 2 checkouts st same timeout');

    await Promise.all([
        buyProductNaive(buyer1.id, gpu.id, 1, 'BUYER1'),
        buyProductNaive(buyer2.id, gpu.id, 1, 'BUYER2'),
    ])


    const finalproduct = await prisma.product.findUnique({
        where: { id: gpu.id },
    })

    const totalOrders = await prisma.order.count();

    console.log("total stock remains: ", finalproduct.stock);
    console.log("total number of orders created: ", totalOrders);




    console.log('\n--- STEP 2: ATOMIC CONDITIONAL UPDATE + $transaction ---');
    await prisma.order.deleteMany();
    await prisma.product.update({
        where: { id: gpu.id },
        data: { stock: 1 },
    });

    await Promise.all([
        buyProductAtomic(buyer1.id, gpu.id, 1, 'BUYER1'),
        buyProductAtomic(buyer2.id, gpu.id, 1, 'BUYER2'),
    ]);

    const fixedProduct = await prisma.product.findUnique({ where: { id: gpu.id } });
    const fixedOrders = await prisma.order.count();
    console.log('total stock remains:', fixedProduct.stock);
    console.log('total number of orders created:', fixedOrders);


    console.log('\n--- STEP 3: OPTIMISTIC LOCKING ---');
    await prisma.order.deleteMany();
    await prisma.product.update({ where: { id: gpu.id }, data: { stock: 1 } });

    await Promise.all([
        buyProductOptimistic(buyer1.id, gpu.id, 1, 'BUYER1'),
        buyProductOptimistic(buyer2.id, gpu.id, 1, 'BUYER2'),
    ]);

    const final = await prisma.product.findUnique({ where: { id: gpu.id } });
    console.log('stock:', final.stock, '| version:', final.version, '| orders:', await prisma.order.count());

    ///// Step 4 The Zod

    console.log('\n--- STEP 4: ZOD VALIDATION + PRISMA ---');
    await prisma.order.deleteMany();
    await prisma.product.update({
        where:{id:gpu.id},
        data:{stock:1},
    });


    await buyProductWithZod({buyerId:buyer1.id,productId:gpu.id,qty:-2},'Bad_QTY');
    await buyProductWithZod({buyerId:buyer1.id,productId:gpu.id,qty:'two'},'BAD_TYPE');
    await buyProductWithZod({buyerId:buyer1.id,productId:gpu.id,qty:999},'NO_STOCK');
    await buyProductWithZod({
        buyerId:buyer1.id,
        productId:gpu.id,
        qty:1,
        note:'its done',
    },'SNEAKY_OK');


    const afterZodorder = await prisma.order.count()
    const afterZod = await prisma.product.findUnique({where:{id:gpu.id}});

    console.log('final Stock: ' , afterZod.stock, '|total orders: ', afterZodorder)















}

main()
    .catch((err) => {
        console.error(err);
    })

    .finally(async () => {
        await prisma.$disconnect()
    })
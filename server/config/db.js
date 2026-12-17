const mongoose = require('mongoose');

const connectDB = async () => {
    if (!process.env.MONGO_URI) {
        throw new Error(
            'MONGO_URI is missing from environment variables'
        );
    }

    const connection = await mongoose.connect(
        process.env.MONGO_URI,
        {
            dbName: 'meshride'
        }
    );

    console.log('MongoDB Connected Successfully');

    console.log(
        `Database Host: ${connection.connection.host}`
    );

    console.log(
        `Database Name: ${connection.connection.name}`
    );
};

module.exports = connectDB;
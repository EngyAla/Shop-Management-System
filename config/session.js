const session = require('express-session');
const connectMongo = require('connect-mongo');
const MongoStore = connectMongo.MongoStore || connectMongo;

const createSessionConfig = () => {
  const mongoUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shop_management';
  const secret = process.env.SESSION_SECRET || 'fallback_session_secret_change_in_production_32chars';
  const isProduction = process.env.NODE_ENV === 'production';

  return session({
    secret,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl,
      collectionName: 'sessions',
      ttl: 24 * 60 * 60, // 1 day
      autoRemove: 'native'
    }),
    cookie: {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  });
};

module.exports = createSessionConfig;

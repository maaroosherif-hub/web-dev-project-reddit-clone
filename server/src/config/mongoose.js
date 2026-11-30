import mongoose from 'mongoose';

// Every model sends "id" instead of "_id" and hides "__v" when it is turned into JSON,
// so the API always returns the shape the frontend expects.
mongoose.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (doc, ret) => {
    delete ret._id;
  },
});

export default mongoose;

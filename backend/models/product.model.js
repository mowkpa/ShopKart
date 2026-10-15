const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price must be positive'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    image: {
      type: String,
      required: [true, 'Product image URL is required'],
      trim: true,
    },
    stock: {
      type: Number,
      default: 0,
      min: [0, 'Stock cannot be negative'],
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const MongooseProduct =
  mongoose.models.Product || mongoose.model('Product', productSchema);

let memoryProducts = [];

const generateHexId = () => {
  return Array.from({ length: 24 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
};

const wrapProductDoc = (doc) => {
  if (!doc) return null;
  const wrapped = { ...doc };
  wrapped.save = async function () {
    const idx = memoryProducts.findIndex(
      (p) => String(p._id) === String(this._id)
    );
    if (idx !== -1) {
      memoryProducts[idx] = { ...this };
    }
    return this;
  };
  return wrapped;
};

const Product = {
  schema: productSchema,

  findByIdSync(id) {
    const rawId = typeof id === 'object' && id?._id ? id._id : id;
    const found = memoryProducts.find((p) => String(p._id) === String(rawId));
    return wrapProductDoc(found);
  },

  async countDocuments() {
    if (mongoose.connection.readyState === 1) {
      return MongooseProduct.countDocuments();
    }
    return memoryProducts.length;
  },

  async insertMany(items) {
    if (mongoose.connection.readyState === 1) {
      return MongooseProduct.insertMany(items);
    }
    const created = items.map((item) =>
      wrapProductDoc({
        _id: generateHexId(),
        ...item,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
    );
    memoryProducts.push(...created);
    return created;
  },

  async create(data) {
    if (mongoose.connection.readyState === 1) {
      return MongooseProduct.create(data);
    }
    const newProduct = wrapProductDoc({
      _id: generateHexId(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    memoryProducts.unshift(newProduct);
    return newProduct;
  },

  find(filter = {}) {
    if (mongoose.connection.readyState === 1) {
      return MongooseProduct.find(filter);
    }

    let results = [...memoryProducts].map(wrapProductDoc);

    // Category filter
    if (filter.category && filter.category.$regex) {
      const catRegex = filter.category.$regex;
      results = results.filter((p) => catRegex.test(p.category));
    }

    // Search filter ($or)
    if (filter.$or && Array.isArray(filter.$or)) {
      const nameRegex = filter.$or[0]?.name?.$regex;
      const descRegex = filter.$or[1]?.description?.$regex;
      results = results.filter(
        (p) =>
          (nameRegex && nameRegex.test(p.name)) ||
          (descRegex && descRegex.test(p.description))
      );
    }

    return {
      sort() {
        return Promise.resolve(results);
      },
      then(resolve, reject) {
        return Promise.resolve(results).then(resolve, reject);
      },
    };
  },

  async findById(id) {
    if (mongoose.connection.readyState === 1) {
      return MongooseProduct.findById(id);
    }
    const rawId = typeof id === 'object' && id?._id ? id._id : id;
    const found = memoryProducts.find((p) => String(p._id) === String(rawId));
    return wrapProductDoc(found);
  },

  async deleteMany(filter) {
    if (mongoose.connection.readyState === 1) {
      return MongooseProduct.deleteMany(filter);
    }
    memoryProducts = [];
    return { deletedCount: memoryProducts.length };
  },
};

module.exports = Product;

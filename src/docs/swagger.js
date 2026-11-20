// OpenAPI 3 specification, served by Swagger UI at /api-docs
// (raw JSON at /api-docs.json).

/* ------------------------------ helpers ------------------------------ */

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const errorRef = (name) => ({ $ref: `#/components/responses/${name}` });

// { success: true, data: <schema>, pagination? }
const success = (description, data, { paginated = false } = {}) => ({
  description,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data,
          ...(paginated && { pagination: ref('Pagination') }),
        },
      },
    },
  },
});

const message = (description, text) => ({
  description,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: text },
        },
      },
    },
  },
});

const body = (schemaName) => ({
  required: true,
  content: { 'application/json': { schema: ref(schemaName) } },
});

const paginationParams = [
  { $ref: '#/components/parameters/Page' },
  { $ref: '#/components/parameters/Limit' },
];
const idParam = { $ref: '#/components/parameters/Id' };

/* ------------------------------ example ids ------------------------------ */

const USER_ID = '6650f1c2a1b2c3d4e5f60718';
const NOTE_ID = '6650f1c2a1b2c3d4e5f60801';
const POST_ID = '6650f1c2a1b2c3d4e5f60901';
const DATE = '2026-11-20T10:30:00.000Z';

/* ------------------------------ spec ------------------------------ */

const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'SecureNotes API',
    version: '1.0.0',
    description: [
      'REST API for a secure note-taking app with JWT authentication and role-based access control.',
      '',
      '**Live API:** https://backend.sanny.pro/api (docs: https://backend.sanny.pro/api-docs)',
      '',
      '**How to test**',
      '1. Call **POST /auth/login** with a demo account (pre-filled).',
      '2. Copy the `token` from the response.',
      '3. Click **Authorize** (top right), paste the token, and call any endpoint.',
      '',
      '**Demo accounts** (after `npm run seed`)',
      '- Admin: `admin@notes.com` / `Admin@123`',
      '- User: `rahim@notes.com` / `User@123`',
      '',
      '**Pagination:** every list endpoint accepts `?page=` and `?limit=` (max 50).',
      '',
      '**Errors** always look like `{ "success": false, "message": "..." }`.',
    ].join('\n'),
  },
  servers: [{ url: '/api', description: 'This server' }],
  tags: [
    { name: 'Auth', description: 'Register, log in, and manage your own profile' },
    { name: 'Notes', description: 'Private notes. Users manage their own; admins can read all' },
    { name: 'Posts', description: 'Public posts' },
    { name: 'Aggregations', description: 'MongoDB aggregation pipelines (Scenario 1 & 2)' },
    { name: 'Users (Admin)', description: 'User management, admin only' },
    { name: 'Health', description: 'Server status' },
  ],

  // Every endpoint needs a JWT unless it overrides this with `security: []`.
  security: [{ bearerAuth: [] }],

  paths: {
    /* ------------------------------ Health ------------------------------ */
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Check that the API is running',
        security: [],
        responses: { 200: message('API is up', 'API is running') },
      },
    },

    /* ------------------------------ Auth ------------------------------ */
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Create an account (role is always "user")',
        description:
          'Public sign-up. A `role` field in the body is ignored, so nobody can register as admin.',
        security: [],
        requestBody: body('RegisterInput'),
        responses: {
          201: { $ref: '#/components/responses/AuthSuccess' },
          400: errorRef('BadRequest'),
          409: errorRef('Conflict'),
          429: errorRef('TooManyRequests'),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in and receive a JWT',
        security: [],
        requestBody: body('LoginInput'),
        responses: {
          200: { $ref: '#/components/responses/AuthSuccess' },
          400: errorRef('BadRequest'),
          401: errorRef('Unauthorized'),
          429: errorRef('TooManyRequests'),
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get my profile',
        responses: {
          200: success('My profile', ref('User')),
          401: errorRef('Unauthorized'),
        },
      },
      patch: {
        tags: ['Auth'],
        summary: 'Update my name and/or interests',
        requestBody: body('UpdateMeInput'),
        responses: {
          200: success('Updated profile', ref('User')),
          400: errorRef('BadRequest'),
          401: errorRef('Unauthorized'),
        },
      },
    },

    /* ------------------------------ Notes ------------------------------ */
    '/notes': {
      get: {
        tags: ['Notes'],
        summary: 'List my notes (newest first, paginated)',
        description: 'Index used: `notes { user: 1, _id: -1 }`',
        parameters: paginationParams,
        responses: {
          200: success('A page of my notes', { type: 'array', items: ref('Note') }, { paginated: true }),
          401: errorRef('Unauthorized'),
        },
      },
      post: {
        tags: ['Notes'],
        summary: 'Create a note',
        requestBody: body('NoteInput'),
        responses: {
          201: success('Created note', ref('Note')),
          400: errorRef('BadRequest'),
          401: errorRef('Unauthorized'),
        },
      },
    },
    '/notes/all': {
      get: {
        tags: ['Notes'],
        summary: "List everyone's notes (admin only)",
        description: 'Sorted by `_id` with no filter, so it uses the default `_id` index.',
        parameters: paginationParams,
        responses: {
          200: success(
            'A page of all notes, each with its owner',
            { type: 'array', items: ref('NoteWithOwner') },
            { paginated: true }
          ),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
        },
      },
    },
    '/notes/{id}': {
      parameters: [idParam],
      get: {
        tags: ['Notes'],
        summary: 'Get one note',
        description: 'A user can only get their own note. An admin can get any note.',
        responses: {
          200: success('The note', ref('NoteWithOwner')),
          400: errorRef('BadRequest'),
          401: errorRef('Unauthorized'),
          404: errorRef('NotFound'),
        },
      },
      patch: {
        tags: ['Notes'],
        summary: 'Update my note',
        requestBody: body('NoteUpdateInput'),
        responses: {
          200: success('Updated note', ref('Note')),
          400: errorRef('BadRequest'),
          401: errorRef('Unauthorized'),
          404: errorRef('NotFound'),
        },
      },
      delete: {
        tags: ['Notes'],
        summary: 'Delete my note',
        responses: {
          200: message('Deleted', 'Note deleted'),
          400: errorRef('BadRequest'),
          401: errorRef('Unauthorized'),
          404: errorRef('NotFound'),
        },
      },
    },

    /* ------------------------------ Posts ------------------------------ */
    '/posts': {
      post: {
        tags: ['Posts'],
        summary: 'Write a public post',
        requestBody: body('PostInput'),
        responses: {
          201: success('Created post', ref('Post')),
          400: errorRef('BadRequest'),
          401: errorRef('Unauthorized'),
        },
      },
    },

    /* --------------------------- Aggregations --------------------------- */
    '/users/interests': {
      get: {
        tags: ['Aggregations'],
        summary: 'Scenario 1: users grouped by interest',
        description: [
          'Exactly **one** `aggregate()` call:',
          '`$match` (uses `users { interests: 1 }`) → `$unwind` → `$group` → `$project` → `$sort` → `$facet`',
          '',
          '`$facet` returns the page and the total count in the same call.',
          'Groups are sorted by user count (most popular first).',
        ].join('\n'),
        parameters: paginationParams,
        responses: {
          200: success(
            'A page of interest groups',
            { type: 'array', items: ref('InterestGroup') },
            { paginated: true }
          ),
          401: errorRef('Unauthorized'),
        },
      },
    },
    '/users/{id}/posts': {
      parameters: [idParam],
      get: {
        tags: ['Aggregations'],
        summary: "Scenario 2: a user's posts using $lookup",
        description: [
          'One aggregation pipeline on `users`:',
          '`$match { _id }` (default `_id` index) → `$lookup` posts on `author` (uses `posts { author: 1, _id: -1 }`) → shape result.',
          '',
          'Posts are public: any logged-in user can read anyone\'s posts.',
        ].join('\n'),
        parameters: paginationParams,
        responses: {
          200: success('The author and a page of their posts', ref('UserPosts'), { paginated: true }),
          400: errorRef('BadRequest'),
          401: errorRef('Unauthorized'),
          404: errorRef('NotFound'),
        },
      },
    },

    /* --------------------------- Users (Admin) --------------------------- */
    '/users': {
      get: {
        tags: ['Users (Admin)'],
        summary: 'List all users (newest first, paginated)',
        description: 'Sorted by `_id`, so it uses the default `_id` index.',
        parameters: paginationParams,
        responses: {
          200: success('A page of users', { type: 'array', items: ref('User') }, { paginated: true }),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
        },
      },
      post: {
        tags: ['Users (Admin)'],
        summary: 'Add a user',
        requestBody: body('CreateUserInput'),
        responses: {
          201: success('Created user', ref('User')),
          400: errorRef('BadRequest'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          409: errorRef('Conflict'),
        },
      },
    },
    '/users/{id}': {
      parameters: [idParam],
      get: {
        tags: ['Users (Admin)'],
        summary: 'Get a user',
        responses: {
          200: success('The user', ref('User')),
          400: errorRef('BadRequest'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('NotFound'),
        },
      },
      patch: {
        tags: ['Users (Admin)'],
        summary: 'Update a user',
        description:
          'Send only the fields to change. `password` is re-hashed. An admin cannot change their own role.',
        requestBody: body('UpdateUserInput'),
        responses: {
          200: success('Updated user', ref('User')),
          400: errorRef('BadRequest'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('NotFound'),
          409: errorRef('Conflict'),
        },
      },
      delete: {
        tags: ['Users (Admin)'],
        summary: 'Remove a user and their notes and posts',
        description: 'An admin cannot delete their own account.',
        responses: {
          200: message('Deleted', 'User and their data deleted'),
          400: errorRef('BadRequest'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('NotFound'),
        },
      },
    },
  },

  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Paste the token from /auth/login (without the word "Bearer").',
      },
    },

    parameters: {
      Page: {
        name: 'page',
        in: 'query',
        schema: { type: 'integer', minimum: 1, default: 1 },
        description: 'Page number',
      },
      Limit: {
        name: 'limit',
        in: 'query',
        schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
        description: 'Items per page (max 50)',
      },
      Id: {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string', pattern: '^[a-f\\d]{24}$', example: USER_ID },
        description: 'MongoDB ObjectId (24 hex characters)',
      },
    },

    schemas: {
      /* ---------- models ---------- */
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: USER_ID },
          name: { type: 'string', example: 'Rahim Uddin' },
          email: { type: 'string', format: 'email', example: 'rahim@notes.com' },
          role: { type: 'string', enum: ['user', 'admin'], example: 'user' },
          interests: { type: 'array', items: { type: 'string' }, example: ['chess', 'reading'] },
          createdAt: { type: 'string', format: 'date-time', example: DATE },
          updatedAt: { type: 'string', format: 'date-time', example: DATE },
        },
      },
      Note: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: NOTE_ID },
          user: { type: 'string', description: 'Owner id', example: USER_ID },
          title: { type: 'string', example: 'Shopping list' },
          content: { type: 'string', example: 'Milk, eggs, bread' },
          createdAt: { type: 'string', format: 'date-time', example: DATE },
          updatedAt: { type: 'string', format: 'date-time', example: DATE },
        },
      },
      NoteWithOwner: {
        allOf: [
          ref('Note'),
          {
            type: 'object',
            properties: {
              user: {
                type: 'object',
                description: 'Owner (populated)',
                properties: {
                  _id: { type: 'string', example: USER_ID },
                  name: { type: 'string', example: 'Rahim Uddin' },
                  email: { type: 'string', example: 'rahim@notes.com' },
                },
              },
            },
          },
        ],
      },
      Post: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: POST_ID },
          author: { type: 'string', example: USER_ID },
          title: { type: 'string', example: 'My first post' },
          content: { type: 'string', example: 'Hello everyone!' },
          createdAt: { type: 'string', format: 'date-time', example: DATE },
          updatedAt: { type: 'string', format: 'date-time', example: DATE },
        },
      },
      UserSummary: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: USER_ID },
          name: { type: 'string', example: 'Rahim Uddin' },
        },
      },
      InterestGroup: {
        type: 'object',
        properties: {
          interest: { type: 'string', example: 'chess' },
          count: { type: 'integer', example: 2 },
          users: {
            type: 'array',
            items: ref('UserSummary'),
            example: [
              { _id: USER_ID, name: 'Rahim Uddin' },
              { _id: '6650f1c2a1b2c3d4e5f60719', name: 'Karim Ahmed' },
            ],
          },
        },
      },
      UserPosts: {
        type: 'object',
        properties: {
          author: ref('UserSummary'),
          posts: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                _id: { type: 'string', example: POST_ID },
                title: { type: 'string', example: 'My first post' },
                content: { type: 'string', example: 'Hello everyone!' },
                createdAt: { type: 'string', format: 'date-time', example: DATE },
                updatedAt: { type: 'string', format: 'date-time', example: DATE },
              },
            },
          },
        },
      },
      Pagination: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          total: { type: 'integer', example: 42 },
          totalPages: { type: 'integer', example: 5 },
        },
      },
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Something went wrong' },
        },
      },

      /* ---------- request bodies ---------- */
      RegisterInput: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', maxLength: 50, example: 'Sadia Islam' },
          email: { type: 'string', format: 'email', example: 'sadia@notes.com' },
          password: { type: 'string', minLength: 6, example: 'Sadia@123' },
          interests: {
            type: 'array',
            items: { type: 'string' },
            example: ['chess', 'music'],
            description: 'Stored lower-cased and de-duplicated',
          },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'admin@notes.com' },
          password: { type: 'string', example: 'Admin@123' },
        },
      },
      UpdateMeInput: {
        type: 'object',
        properties: {
          name: { type: 'string', example: 'Rahim U.' },
          interests: { type: 'array', items: { type: 'string' }, example: ['chess', 'travel'] },
        },
      },
      NoteInput: {
        type: 'object',
        required: ['title'],
        properties: {
          title: { type: 'string', maxLength: 120, example: 'Shopping list' },
          content: { type: 'string', maxLength: 5000, example: 'Milk, eggs, bread' },
        },
      },
      NoteUpdateInput: {
        type: 'object',
        properties: {
          title: { type: 'string', maxLength: 120, example: 'Updated title' },
          content: { type: 'string', maxLength: 5000, example: 'Updated content' },
        },
      },
      PostInput: {
        type: 'object',
        required: ['title', 'content'],
        properties: {
          title: { type: 'string', maxLength: 120, example: 'My first post' },
          content: { type: 'string', maxLength: 5000, example: 'Hello everyone!' },
        },
      },
      CreateUserInput: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', example: 'New Person' },
          email: { type: 'string', format: 'email', example: 'new@notes.com' },
          password: { type: 'string', minLength: 6, example: 'Secret@123' },
          role: { type: 'string', enum: ['user', 'admin'], default: 'user' },
          interests: { type: 'array', items: { type: 'string' }, example: ['reading'] },
        },
      },
      UpdateUserInput: {
        type: 'object',
        properties: {
          name: { type: 'string', example: 'Renamed Person' },
          email: { type: 'string', format: 'email', example: 'renamed@notes.com' },
          password: { type: 'string', minLength: 6, description: 'Optional: new password' },
          role: { type: 'string', enum: ['user', 'admin'], example: 'admin' },
          interests: { type: 'array', items: { type: 'string' }, example: ['chess'] },
        },
      },
    },

    responses: {
      AuthSuccess: {
        description: 'Logged in. Use `token` with the Authorize button.',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: true },
                token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
                data: ref('User'),
              },
            },
          },
        },
      },
      BadRequest: {
        description: 'Validation error, invalid id, or malformed JSON',
        content: {
          'application/json': {
            schema: ref('Error'),
            example: { success: false, message: 'Title is required' },
          },
        },
      },
      Unauthorized: {
        description: 'Missing, invalid or expired token (or wrong login credentials)',
        content: {
          'application/json': {
            schema: ref('Error'),
            example: { success: false, message: 'Not authorized, please log in' },
          },
        },
      },
      Forbidden: {
        description: 'Logged in, but not an admin',
        content: {
          'application/json': {
            schema: ref('Error'),
            example: { success: false, message: 'You do not have permission to perform this action' },
          },
        },
      },
      NotFound: {
        description: 'Resource not found (or it belongs to someone else)',
        content: {
          'application/json': {
            schema: ref('Error'),
            example: { success: false, message: 'Note not found' },
          },
        },
      },
      Conflict: {
        description: 'Email already registered (unique index)',
        content: {
          'application/json': {
            schema: ref('Error'),
            example: { success: false, message: 'email already exists' },
          },
        },
      },
      TooManyRequests: {
        description: 'Rate limit reached',
        content: {
          'application/json': {
            schema: ref('Error'),
            example: {
              success: false,
              message: 'Too many login attempts, please try again in 15 minutes',
            },
          },
        },
      },
    },
  },
};

export default swaggerSpec;

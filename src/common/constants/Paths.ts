
export default {
  Base: '/api',
  Users: {
    Base: '/users',
    List: '/',
    Get: '/:id',
    Add: '/',
    Update: '/:id',
    Delete: '/:id',
  },
  Topics: {
    Base: '/topics',
    List: '/',
    Get: '/:id',
    GetLatest: '/original/:originalId',
    GetVersion: '/original/:originalId/version',
    GetAllVersions: '/original/:originalId/versions',
    Add: '/',
    Update: '/original/:originalId',
    Delete: '/original/:originalId',
    GetWithSubtopics: '/original/:originalId/subtopics',
    FindPath: '/original/:originalId/path',
  },
  Auth: {
    Login: '/login',
  },
} as const;

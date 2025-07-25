require('tsconfig-paths').register({
  baseUrl: './dist',
  paths: {
    '@models/*': ['models/*'],
    '@services/*': ['services/*'],
    '@middleware/*': ['middleware/*'],
    '@controllers/*': ['controllers/*'],
    '@routes/*': ['routes/*'],
    '@utils/*': ['utils/*'],
    '@types/*': ['types/*'],
    '@app-types/*': ['types/*'],
    '@config/*': ['config/*']
  }
});
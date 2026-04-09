// webpack.config.js
const { codeInspectorPlugin } = require('code-inspector-plugin');

module.exports = function override(config, env) {
  if (env === 'development') {
    config.plugins.push(
      codeInspectorPlugin({
        bundler: 'webpack',
        editor: 'idea',
        hotKeys: ['altKey']
      })
    );
    config.devServer = {
      ...config.devServer,
      client: {
        overlay: false
      }
    };
  }

  // Suppress "Failed to parse source map" warnings from node_modules
  // (e.g. stylis-plugin-rtl ships a broken source map reference)
  config.module.rules = config.module.rules.map((rule) => {
    if (rule.loader && rule.loader.includes('source-map-loader')) {
      return { ...rule, exclude: /node_modules/ };
    }
    if (Array.isArray(rule.oneOf)) {
      rule.oneOf = rule.oneOf.map((oneOfRule) => {
        if (
          oneOfRule.loader &&
          oneOfRule.loader.includes('source-map-loader')
        ) {
          return { ...oneOfRule, exclude: /node_modules/ };
        }
        return oneOfRule;
      });
    }
    return rule;
  });

  return config;
};

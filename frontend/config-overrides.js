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

  // Fix webpack 5 "fully specified" ESM resolution error for packages like framer-motion v12
  config.module.rules.unshift({
    test: /\.m?js$/,
    resolve: {
      fullySpecified: false
    }
  });

  // Allow babel-loader to transpile ESM-only packages (react-markdown v10, remark-gfm v4, etc.)
  const esmPackages = [
    'react-markdown',
    'remark-gfm',
    'remark-parse',
    'remark-rehype',
    'rehype-react',
    'unified',
    'bail',
    'is-plain-obj',
    'trough',
    'vfile',
    'vfile-message',
    'unist-util-stringify-position',
    'mdast-util-from-markdown',
    'mdast-util-to-markdown',
    'mdast-util-to-hast',
    'mdast-util-gfm',
    'mdast-util-gfm-autolink-literal',
    'mdast-util-gfm-footnote',
    'mdast-util-gfm-strikethrough',
    'mdast-util-gfm-table',
    'mdast-util-gfm-task-list-item',
    'micromark',
    'micromark-core-commonmark',
    'micromark-extension-gfm',
    'micromark-factory-destination',
    'micromark-factory-label',
    'micromark-factory-space',
    'micromark-factory-title',
    'micromark-factory-whitespace',
    'micromark-util-character',
    'micromark-util-chunked',
    'micromark-util-classify-character',
    'micromark-util-combine-extensions',
    'micromark-util-decode-numeric-character-reference',
    'micromark-util-decode-string',
    'micromark-util-encode',
    'micromark-util-html-tag-name',
    'micromark-util-normalize-identifier',
    'micromark-util-resolve-all',
    'micromark-util-sanitize-uri',
    'micromark-util-subtokenize',
    'micromark-util-symbol',
    'micromark-util-types',
    'unist-util-is',
    'unist-util-position',
    'unist-util-remove-position',
    'unist-util-visit',
    'unist-util-visit-parents',
    'hast-util-from-parse5',
    'hast-util-to-jsx-runtime',
    'hast-util-whitespace',
    'property-information',
    'space-separated-tokens',
    'comma-separated-tokens',
    'zwitch',
    'hastscript',
    'ccount',
    'devlop',
    'decode-named-character-reference',
    'character-entities',
    'trim-lines',
    'extend'
  ];
  const esmPackagesRegex = new RegExp(
    `node_modules[\\/](${esmPackages.join('|')})[\\/]`
  );

  config.module.rules = config.module.rules.map((rule) => {
    if (Array.isArray(rule.oneOf)) {
      rule.oneOf = rule.oneOf.map((oneOfRule) => {
        if (
          oneOfRule.loader &&
          (oneOfRule.loader.includes('babel-loader') || oneOfRule.loader.includes('@babel/loader'))
        ) {
          return {
            ...oneOfRule,
            exclude: (modulePath) => {
              if (esmPackagesRegex.test(modulePath)) return false;
              return /node_modules/.test(modulePath);
            }
          };
        }
        return oneOfRule;
      });
    }
    return rule;
  });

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

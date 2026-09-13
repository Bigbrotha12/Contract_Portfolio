module.exports = {
    webpack: (config) => {
      config.resolve.fallback = { fs: false, net: false, tls: false };

      // Optional wallet-provider SDKs referenced by @wagmi/connectors. The explorer
      // only registers the injected connector, so these are never loaded at runtime;
      // aliasing them keeps the build free of "Module not found" warnings.
      config.resolve.alias = {
        ...config.resolve.alias,
        "@base-org/account": false,
        "@coinbase/wallet-sdk": false,
        "@metamask/connect-evm": false,
        "@react-native-async-storage/async-storage": false,
        "@safe-global/safe-apps-provider": false,
        "@safe-global/safe-apps-sdk": false,
        "@walletconnect/ethereum-provider": false,
        accounts: false,
      };
      return config;
    },
  };
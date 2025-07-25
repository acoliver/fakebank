#!/bin/bash

# Patch script to fix missing .js extensions in client packages

echo "Patching @fakebank/customer-client..."
# Fix the main index.js
sed -i '' "s/from '\.\/CustomerClient'/from '.\/CustomerClient.js'/g" node_modules/@fakebank/customer-client/dist/index.js
# Fix the client/index.js
sed -i '' "s/from '\.\/CustomerClient'/from '.\/CustomerClient.js'/g" node_modules/@fakebank/customer-client/dist/client/index.js

echo "Patching @fakebank/credit-rating-client..."
# Fix the index.js files
find node_modules/@fakebank/credit-rating-client -name "index.js" -type f -exec sed -i '' "s/from '\.\/CreditRatingClient'/from '.\/CreditRatingClient.js'/g" {} \;

echo "Patches applied!"
const fs = require('fs').promises;
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

// Read data from JSON file
async function readData(filename) {
    try {
        const filePath = path.join(DATA_DIR, `${filename}.json`);
        const data = await fs.readFile(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error(`Error reading ${filename}.json:`, error);
        return [];
    }
}

// Write data to JSON file
async function writeData(filename, data) {
    try {
        const filePath = path.join(DATA_DIR, `${filename}.json`);
        await fs.writeFile(filePath, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error(`Error writing ${filename}.json:`, error);
        throw error;
    }
}

module.exports = {
    readData,
    writeData
};

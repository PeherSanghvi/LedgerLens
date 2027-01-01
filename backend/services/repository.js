// DynamoDB repository. Table keys: PK userId, SK receiptId.
// A second small table holds the monthly Textract page counter.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand,
  UpdateCommand, DeleteCommand,
} from '@aws-sdk/lib-dynamodb';

export function createRepository({
  tableName = process.env.RECEIPTS_TABLE,
  usageTableName = process.env.USAGE_TABLE,
  client = null,
} = {}) {
  const doc = client || DynamoDBDocumentClient.from(new DynamoDBClient({}), {
    marshallOptions: { removeUndefinedValues: true },
  });

  return {
    async putReceipt(receipt) {
      await doc.send(new PutCommand({ TableName: tableName, Item: receipt }));
      return receipt;
    },

    async getReceipt(userId, receiptId) {
      const res = await doc.send(new GetCommand({
        TableName: tableName, Key: { userId, receiptId },
      }));
      return res.Item || null;
    },

    // Full partition query with pagination (a user's receipts for reporting).
    async listByUser(userId) {
      const items = [];
      let lastKey;
      do {
        const res = await doc.send(new QueryCommand({
          TableName: tableName,
          KeyConditionExpression: 'userId = :u',
          ExpressionAttributeValues: { ':u': userId },
          ExclusiveStartKey: lastKey,
        }));
        items.push(...(res.Items || []));
        lastKey = res.LastEvaluatedKey;
      } while (lastKey);
      return items;
    },

    async updateReceipt(userId, receiptId, fields) {
      const names = {}; const values = {}; const sets = [];
      for (const [key, value] of Object.entries(fields)) {
        names[`#${key}`] = key;
        values[`:${key}`] = value;
        sets.push(`#${key} = :${key}`);
      }
      const res = await doc.send(new UpdateCommand({
        TableName: tableName,
        Key: { userId, receiptId },
        UpdateExpression: `SET ${sets.join(', ')}`,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        ConditionExpression: 'attribute_exists(receiptId)',
        ReturnValues: 'ALL_NEW',
      }));
      return res.Attributes;
    },

    async deleteReceipt(userId, receiptId) {
      await doc.send(new DeleteCommand({
        TableName: tableName, Key: { userId, receiptId },
      }));
    },

    // Atomic Textract page reservation: increments the month counter only
    // while it is below `limit`. Returns true if a page was reserved.
    async reserveTextractPage(month, limit) {
      try {
        await doc.send(new UpdateCommand({
          TableName: usageTableName,
          Key: { month },
          UpdateExpression: 'SET pagesUsed = if_not_exists(pagesUsed, :zero) + :one',
          ConditionExpression: 'attribute_not_exists(pagesUsed) OR pagesUsed < :limit',
          ExpressionAttributeValues: { ':zero': 0, ':one': 1, ':limit': limit },
        }));
        return true;
      } catch (err) {
        if (err.name === 'ConditionalCheckFailedException') return false;
        throw err;
      }
    },
  };
}

import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";

// Validation schemas
const createPageSchema = z.object({
  title: z.string().optional(),
  emoji: z.string().nullable().optional(),
  cover: z.string().nullable().optional(),
  slug: z.string().nullable().optional(),
  type: z.enum(['page', 'database']).optional(),
  parentId: z.string().nullable().optional(),
  workspaceId: z.string(),
  lastEditedBy: z.string().optional(),
  isFavorite: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  order: z.number().optional(),
  properties: z.unknown().nullable().optional()
});

const updatePageSchema = z.object({
  title: z.string().optional(),
  emoji: z.string().nullable().optional(),
  cover: z.string().nullable().optional(),
  slug: z.string().nullable().optional(),
  type: z.enum(['page', 'database']).optional(),
  parentId: z.string().nullable().optional(),
  isFavorite: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  order: z.number().optional(),
  properties: z.unknown().nullable().optional()
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Page routes
  
  // Create page
  app.post('/api/pages', async (req, res) => {
    try {
      const validatedData = createPageSchema.parse(req.body);
      
      // Validate parentId if provided
      if (validatedData.parentId) {
        const parentPage = await storage.getPage(validatedData.parentId);
        if (!parentPage) {
          return res.status(400).json({ error: 'Parent page not found' });
        }
        
        // Ensure parent belongs to the same workspace
        if (parentPage.workspaceId !== validatedData.workspaceId) {
          return res.status(400).json({ error: 'Parent page must belong to the same workspace' });
        }
      }
      
      // Set createdBy server-side (use default user for now, should come from auth context)
      const defaultUserId = 'default-user-id';
      const pageData = {
        ...validatedData,
        createdBy: defaultUserId
      };
      
      const page = await storage.createPage(pageData);
      res.json(page);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid input', details: error.errors });
      }
      res.status(500).json({ error: 'Failed to create page' });
    }
  });

  // Get page
  app.get('/api/pages/:id', async (req, res) => {
    try {
      const page = await storage.getPage(req.params.id);
      if (!page) {
        return res.status(404).json({ error: 'Page not found' });
      }
      res.json(page);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get page' });
    }
  });

  // Get all pages
  app.get('/api/pages', async (req, res) => {
    try {
      const pages = await storage.getAllPages();
      res.json(pages);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get pages' });
    }
  });

  // Update page
  app.put('/api/pages/:id', async (req, res) => {
    try {
      const validatedData = updatePageSchema.parse(req.body);
      
      // Get current page to check workspace
      const currentPage = await storage.getPage(req.params.id);
      if (!currentPage) {
        return res.status(404).json({ error: 'Page not found' });
      }
      
      // Validate parentId if provided
      if (validatedData.parentId) {
        const parentPage = await storage.getPage(validatedData.parentId);
        if (!parentPage) {
          return res.status(400).json({ error: 'Parent page not found' });
        }
        
        // Prevent circular reference
        if (validatedData.parentId === req.params.id) {
          return res.status(400).json({ error: 'Page cannot be its own parent' });
        }
        
        // Ensure parent belongs to the same workspace
        if (parentPage.workspaceId !== currentPage.workspaceId) {
          return res.status(400).json({ error: 'Parent page must belong to the same workspace' });
        }
      }
      
      const page = await storage.updatePage(req.params.id, validatedData);
      if (!page) {
        return res.status(404).json({ error: 'Page not found' });
      }
      res.json(page);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid input', details: error.errors });
      }
      res.status(500).json({ error: 'Failed to update page' });
    }
  });

  // Delete page
  app.delete('/api/pages/:id', async (req, res) => {
    try {
      const deleted = await storage.deletePage(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Page not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete page' });
    }
  });

  // Database routes
  
  // Create database
  app.post('/api/databases', async (req, res) => {
    try {
      const database = await storage.createDatabase(req.body);
      res.json(database);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create database' });
    }
  });

  // Get database
  app.get('/api/databases/:id', async (req, res) => {
    try {
      const database = await storage.getDatabase(req.params.id);
      if (!database) {
        return res.status(404).json({ error: 'Database not found' });
      }
      res.json(database);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get database' });
    }
  });

  // Update database
  app.put('/api/databases/:id', async (req, res) => {
    try {
      const database = await storage.updateDatabase(req.params.id, req.body);
      if (!database) {
        return res.status(404).json({ error: 'Database not found' });
      }
      res.json(database);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update database' });
    }
  });

  // Delete database
  app.delete('/api/databases/:id', async (req, res) => {
    try {
      const deleted = await storage.deleteDatabase(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Database not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete database' });
    }
  });

  // Database Properties routes

  // Create property
  app.post('/api/databases/:databaseId/properties', async (req, res) => {
    try {
      const property = await storage.createDatabaseProperty({
        ...req.body,
        databaseId: req.params.databaseId
      });
      res.json(property);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create property' });
    }
  });

  // Get properties for database
  app.get('/api/databases/:databaseId/properties', async (req, res) => {
    try {
      const properties = await storage.getDatabaseProperties(req.params.databaseId);
      res.json(properties);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get properties' });
    }
  });

  // Update property
  app.put('/api/properties/:id', async (req, res) => {
    try {
      const property = await storage.updateDatabaseProperty(req.params.id, req.body);
      if (!property) {
        return res.status(404).json({ error: 'Property not found' });
      }
      res.json(property);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update property' });
    }
  });

  // Delete property
  app.delete('/api/properties/:id', async (req, res) => {
    try {
      const deleted = await storage.deleteDatabaseProperty(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Property not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete property' });
    }
  });

  // Database Rows routes

  // Create row
  app.post('/api/databases/:databaseId/rows', async (req, res) => {
    try {
      const row = await storage.createDatabaseRow({
        ...req.body,
        databaseId: req.params.databaseId
      });
      res.json(row);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create row' });
    }
  });

  // Get rows for database
  app.get('/api/databases/:databaseId/rows', async (req, res) => {
    try {
      const rows = await storage.getDatabaseRows(req.params.databaseId);
      res.json(rows);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get rows' });
    }
  });

  // Update row
  app.put('/api/rows/:id', async (req, res) => {
    try {
      const row = await storage.updateDatabaseRow(req.params.id, req.body);
      if (!row) {
        return res.status(404).json({ error: 'Row not found' });
      }
      res.json(row);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update row' });
    }
  });

  // Delete row
  app.delete('/api/rows/:id', async (req, res) => {
    try {
      const deleted = await storage.deleteDatabaseRow(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Row not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete row' });
    }
  });

  // Row Values routes

  // Set row value
  app.put('/api/rows/:rowId/values/:propertyId', async (req, res) => {
    try {
      const value = await storage.setRowValue(req.params.rowId, req.params.propertyId, req.body.value);
      res.json(value);
    } catch (error) {
      res.status(500).json({ error: 'Failed to set row value' });
    }
  });

  // Get row values
  app.get('/api/rows/:rowId/values', async (req, res) => {
    try {
      const values = await storage.getRowValues(req.params.rowId);
      res.json(values);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get row values' });
    }
  });

  // Delete row value
  app.delete('/api/rows/:rowId/values/:propertyId', async (req, res) => {
    try {
      const deleted = await storage.deleteRowValue(req.params.rowId, req.params.propertyId);
      if (!deleted) {
        return res.status(404).json({ error: 'Row value not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete row value' });
    }
  });

  // Database Views routes

  // Create view
  app.post('/api/databases/:databaseId/views', async (req, res) => {
    try {
      const view = await storage.createDatabaseView({
        ...req.body,
        databaseId: req.params.databaseId
      });
      res.json(view);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create view' });
    }
  });

  // Get views for database
  app.get('/api/databases/:databaseId/views', async (req, res) => {
    try {
      const views = await storage.getDatabaseViews(req.params.databaseId);
      res.json(views);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get views' });
    }
  });

  // Update view
  app.put('/api/views/:id', async (req, res) => {
    try {
      const view = await storage.updateDatabaseView(req.params.id, req.body);
      if (!view) {
        return res.status(404).json({ error: 'View not found' });
      }
      res.json(view);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update view' });
    }
  });

  // Delete view
  app.delete('/api/views/:id', async (req, res) => {
    try {
      const deleted = await storage.deleteDatabaseView(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'View not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete view' });
    }
  });

  // ============ COLLABORATION ENDPOINTS ============
  
  // Comments endpoints
  app.post('/api/pages/:pageId/comments', async (req, res) => {
    try {
      const comment = await storage.createComment({
        ...req.body,
        pageId: req.params.pageId
      });
      res.json(comment);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create comment' });
    }
  });

  app.get('/api/pages/:pageId/comments', async (req, res) => {
    try {
      const comments = await storage.getComments(req.params.pageId);
      res.json(comments);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get comments' });
    }
  });

  app.put('/api/comments/:id', async (req, res) => {
    try {
      const comment = await storage.updateComment(req.params.id, req.body);
      if (!comment) {
        return res.status(404).json({ error: 'Comment not found' });
      }
      res.json(comment);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update comment' });
    }
  });

  app.delete('/api/comments/:id', async (req, res) => {
    try {
      const deleted = await storage.deleteComment(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Comment not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete comment' });
    }
  });

  app.post('/api/comments/:id/resolve', async (req, res) => {
    try {
      const comment = await storage.resolveComment(req.params.id, req.body.resolvedBy);
      if (!comment) {
        return res.status(404).json({ error: 'Comment not found' });
      }
      res.json(comment);
    } catch (error) {
      res.status(500).json({ error: 'Failed to resolve comment' });
    }
  });

  // Permissions endpoints
  app.post('/api/pages/:pageId/permissions', async (req, res) => {
    try {
      const permission = await storage.createPermission({
        ...req.body,
        pageId: req.params.pageId
      });
      res.json(permission);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create permission' });
    }
  });

  app.get('/api/pages/:pageId/permissions', async (req, res) => {
    try {
      const permissions = await storage.getPermissions(req.params.pageId);
      res.json(permissions);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get permissions' });
    }
  });

  app.put('/api/permissions/:id', async (req, res) => {
    try {
      const permission = await storage.updatePermission(req.params.id, req.body);
      if (!permission) {
        return res.status(404).json({ error: 'Permission not found' });
      }
      res.json(permission);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update permission' });
    }
  });

  app.delete('/api/permissions/:id', async (req, res) => {
    try {
      const deleted = await storage.deletePermission(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Permission not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete permission' });
    }
  });

  app.post('/api/pages/:pageId/public-link', async (req, res) => {
    try {
      const publicLink = await storage.createPublicLink(req.params.pageId, req.body);
      res.json(publicLink);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create public link' });
    }
  });

  app.get('/api/public/:publicId', async (req, res) => {
    try {
      const page = await storage.getPageByPublicId(req.params.publicId);
      if (!page) {
        return res.status(404).json({ error: 'Page not found' });
      }
      res.json(page);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get public page' });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}

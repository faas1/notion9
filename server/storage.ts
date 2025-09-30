import { 
  type User, 
  type InsertUser, 
  type Page, 
  type InsertPage,
  type Database,
  type InsertDatabase,
  type DatabaseProperty,
  type DatabaseRow,
  type DatabaseView,
  type DatabaseRowValue,
  comments,
  permissions
} from "@shared/schema";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";

// Storage interface for all CRUD operations
export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Page operations
  createPage(page: Omit<Page, 'id' | 'createdAt' | 'updatedAt'>): Promise<Page>;
  getPage(id: string): Promise<Page | undefined>;
  getAllPages(): Promise<Page[]>;
  updatePage(id: string, updates: Partial<Page>): Promise<Page | undefined>;
  deletePage(id: string): Promise<boolean>;
  
  // Database operations
  createDatabase(database: InsertDatabase): Promise<Database>;
  getDatabase(id: string): Promise<Database | undefined>;
  updateDatabase(id: string, updates: Partial<Database>): Promise<Database | undefined>;
  deleteDatabase(id: string): Promise<boolean>;
  
  // Database Properties operations
  createDatabaseProperty(property: Omit<DatabaseProperty, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseProperty>;
  getDatabaseProperties(databaseId: string): Promise<DatabaseProperty[]>;
  updateDatabaseProperty(id: string, updates: Partial<DatabaseProperty>): Promise<DatabaseProperty | undefined>;
  deleteDatabaseProperty(id: string): Promise<boolean>;
  
  // Database Rows operations
  createDatabaseRow(row: Omit<DatabaseRow, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseRow>;
  getDatabaseRows(databaseId: string): Promise<DatabaseRow[]>;
  updateDatabaseRow(id: string, updates: Partial<DatabaseRow>): Promise<DatabaseRow | undefined>;
  deleteDatabaseRow(id: string): Promise<boolean>;
  
  // Database Row Values operations
  setRowValue(rowId: string, propertyId: string, value: any): Promise<DatabaseRowValue>;
  getRowValues(rowId: string): Promise<DatabaseRowValue[]>;
  deleteRowValue(rowId: string, propertyId: string): Promise<boolean>;
  
  // Database Views operations
  createDatabaseView(view: Omit<DatabaseView, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseView>;
  getDatabaseViews(databaseId: string): Promise<DatabaseView[]>;
  updateDatabaseView(id: string, updates: Partial<DatabaseView>): Promise<DatabaseView | undefined>;
  deleteDatabaseView(id: string): Promise<boolean>;
  
  // Comments operations
  createComment(comment: Omit<typeof comments.$inferInsert, 'id' | 'createdAt' | 'updatedAt'>): Promise<typeof comments.$inferSelect>;
  getComments(pageId: string): Promise<(typeof comments.$inferSelect)[]>;
  updateComment(id: string, updates: Partial<typeof comments.$inferInsert>): Promise<typeof comments.$inferSelect | undefined>;
  deleteComment(id: string): Promise<boolean>;
  resolveComment(id: string, resolvedBy: string): Promise<typeof comments.$inferSelect | undefined>;
  
  // Permissions operations
  createPermission(permission: Omit<typeof permissions.$inferInsert, 'id' | 'createdAt'>): Promise<typeof permissions.$inferSelect>;
  getPermissions(pageId: string): Promise<(typeof permissions.$inferSelect)[]>;
  updatePermission(id: string, updates: Partial<typeof permissions.$inferInsert>): Promise<typeof permissions.$inferSelect | undefined>;
  deletePermission(id: string): Promise<boolean>;
  createPublicLink(pageId: string, data: { role: string; type: string; createdBy: string }): Promise<typeof permissions.$inferSelect>;
  getPageByPublicId(publicId: string): Promise<any>;
}

export class MemStorage implements IStorage {
  protected users: Map<string, User>;
  protected pages: Map<string, Page>;
  protected databases: Map<string, Database>;
  protected databaseProperties: Map<string, DatabaseProperty>;
  protected databaseRows: Map<string, DatabaseRow>;
  protected databaseRowValues: Map<string, DatabaseRowValue>;
  protected databaseViews: Map<string, DatabaseView>;
  protected comments: Map<string, typeof comments.$inferSelect>;
  protected permissions: Map<string, typeof permissions.$inferSelect>;

  constructor() {
    this.users = new Map();
    this.pages = new Map();
    this.databases = new Map();
    this.databaseProperties = new Map();
    this.databaseRows = new Map();
    this.databaseRowValues = new Map();
    this.databaseViews = new Map();
    this.comments = new Map();
    this.permissions = new Map();
    
    // Create default user for audit trails
    this.createDefaultUser();
  }
  
  private async createDefaultUser() {
    const defaultUser: User = {
      id: 'default-user-id',
      email: 'usuario@notion.com',
      username: 'Usuario Padrão',
      password: 'hashed-password',
      avatar: null,
      fullName: 'Usuário do Sistema',
      preferences: null,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.users.set('default-user-id', defaultUser);
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const now = new Date();
    const user: User = { 
      ...insertUser, 
      id, 
      avatar: null,
      fullName: insertUser.fullName || null,
      preferences: null,
      createdAt: now,
      updatedAt: now
    };
    this.users.set(id, user);
    return user;
  }

  // Page operations
  async createPage(page: Omit<Page, 'id' | 'createdAt' | 'updatedAt'>): Promise<Page> {
    const id = randomUUID();
    const now = new Date();
    const defaultUserId = 'default-user-id';
    const newPage: Page = {
      ...page,
      id,
      title: page.title || 'Untitled',
      emoji: page.emoji || null,
      cover: page.cover || null,
      slug: page.slug || null,
      type: page.type || 'page',
      parentId: page.parentId || null,
      workspaceId: page.workspaceId,
      createdBy: page.createdBy || defaultUserId,
      lastEditedBy: page.lastEditedBy || defaultUserId,
      isArchived: page.isArchived || false,
      isPublished: page.isPublished || false,
      isFavorite: page.isFavorite || false,
      order: page.order || 0,
      properties: page.properties || null,
      createdAt: now,
      updatedAt: now
    };
    this.pages.set(id, newPage);
    return newPage;
  }

  async getPage(id: string): Promise<Page | undefined> {
    return this.pages.get(id);
  }

  async getAllPages(): Promise<Page[]> {
    return Array.from(this.pages.values());
  }

  async updatePage(id: string, updates: Partial<Page>): Promise<Page | undefined> {
    const page = this.pages.get(id);
    if (!page) return undefined;
    
    // Protect immutable fields - remove them from updates
    const { id: _id, createdAt: _createdAt, createdBy: _createdBy, workspaceId: _workspaceId, ...safeUpdates } = updates as any;
    
    const defaultUserId = 'default-user-id';
    const updatedPage: Page = {
      ...page,
      ...safeUpdates,
      lastEditedBy: safeUpdates.lastEditedBy || defaultUserId,
      updatedAt: new Date()
    };
    this.pages.set(id, updatedPage);
    return updatedPage;
  }

  async deletePage(id: string): Promise<boolean> {
    const deleted = this.pages.delete(id);
    if (deleted) {
      // Cascade delete: remove child pages
      const childPages = Array.from(this.pages.values()).filter(p => p.parentId === id);
      for (const childPage of childPages) {
        await this.deletePage(childPage.id);
      }
      
      // Delete ALL associated databases (not just the first one)
      const databases = Array.from(this.databases.values()).filter(d => d.pageId === id);
      for (const database of databases) {
        await this.deleteDatabase(database.id);
      }
    }
    return deleted;
  }

  // Database operations
  async createDatabase(database: InsertDatabase): Promise<Database> {
    const id = randomUUID();
    const now = new Date();
    const newDatabase: Database = {
      ...database,
      id,
      title: database.title || 'Untitled Database',
      cover: null,
      icon: database.icon || null,
      description: database.description || null,
      createdAt: now,
      updatedAt: now
    };
    this.databases.set(id, newDatabase);
    return newDatabase;
  }

  async getDatabase(id: string): Promise<Database | undefined> {
    return this.databases.get(id);
  }

  async updateDatabase(id: string, updates: Partial<Database>): Promise<Database | undefined> {
    const database = this.databases.get(id);
    if (!database) return undefined;
    
    const updatedDatabase = {
      ...database,
      ...updates,
      updatedAt: new Date()
    };
    this.databases.set(id, updatedDatabase);
    return updatedDatabase;
  }

  async deleteDatabase(id: string): Promise<boolean> {
    const deleted = this.databases.delete(id);
    if (deleted) {
      // Cascade delete: use the dedicated delete methods to ensure proper cleanup
      const propertiesToDelete = Array.from(this.databaseProperties.keys()).filter(propId => {
        const prop = this.databaseProperties.get(propId);
        return prop?.databaseId === id;
      });
      
      const rowsToDelete = Array.from(this.databaseRows.keys()).filter(rowId => {
        const row = this.databaseRows.get(rowId);
        return row?.databaseId === id;
      });
      
      const viewsToDelete = Array.from(this.databaseViews.keys()).filter(viewId => {
        const view = this.databaseViews.get(viewId);
        return view?.databaseId === id;
      });

      // Use dedicated delete methods to ensure cascading cleanup
      for (const propId of propertiesToDelete) {
        await this.deleteDatabaseProperty(propId);
      }
      
      for (const rowId of rowsToDelete) {
        await this.deleteDatabaseRow(rowId);
      }
      
      for (const viewId of viewsToDelete) {
        await this.deleteDatabaseView(viewId);
      }
    }
    return deleted;
  }

  // Database Properties operations
  async createDatabaseProperty(property: Omit<DatabaseProperty, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseProperty> {
    // Validate that the database exists
    if (!this.databases.has(property.databaseId)) {
      throw new Error(`Database with id ${property.databaseId} does not exist`);
    }
    
    const id = randomUUID();
    const now = new Date();
    const newProperty: DatabaseProperty = {
      ...property,
      id,
      createdAt: now,
      updatedAt: now
    };
    this.databaseProperties.set(id, newProperty);
    return newProperty;
  }

  async getDatabaseProperties(databaseId: string): Promise<DatabaseProperty[]> {
    return Array.from(this.databaseProperties.values()).filter(
      prop => prop.databaseId === databaseId
    );
  }

  async updateDatabaseProperty(id: string, updates: Partial<DatabaseProperty>): Promise<DatabaseProperty | undefined> {
    const property = this.databaseProperties.get(id);
    if (!property) return undefined;
    
    // If databaseId is being changed, validate the target database exists
    if (updates.databaseId && updates.databaseId !== property.databaseId) {
      if (!this.databases.has(updates.databaseId)) {
        throw new Error(`Target database with id ${updates.databaseId} does not exist`);
      }
      
      // Clean up orphaned row values when changing database
      // Remove all row values for this property since they would be mismatched
      const valuesToDelete = Array.from(this.databaseRowValues.keys()).filter(valueId => {
        const value = this.databaseRowValues.get(valueId);
        return value?.propertyId === id;
      });
      valuesToDelete.forEach(valueId => this.databaseRowValues.delete(valueId));
    }
    
    const updatedProperty = {
      ...property,
      ...updates,
      updatedAt: new Date()
    };
    this.databaseProperties.set(id, updatedProperty);
    return updatedProperty;
  }

  async deleteDatabaseProperty(id: string): Promise<boolean> {
    const deleted = this.databaseProperties.delete(id);
    if (deleted) {
      // Cascade delete: remove all row values for this property
      const valuesToDelete = Array.from(this.databaseRowValues.keys()).filter(valueId => {
        const value = this.databaseRowValues.get(valueId);
        return value?.propertyId === id;
      });
      valuesToDelete.forEach(valueId => this.databaseRowValues.delete(valueId));
    }
    return deleted;
  }

  // Database Rows operations
  async createDatabaseRow(row: Omit<DatabaseRow, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseRow> {
    // Validate that the database exists
    if (!this.databases.has(row.databaseId)) {
      throw new Error(`Database with id ${row.databaseId} does not exist`);
    }
    
    const id = randomUUID();
    const now = new Date();
    // Default user for now - in production this would come from authentication context
    const defaultUserId = 'default-user-id';
    const newRow: DatabaseRow = {
      ...row,
      id,
      createdBy: row.createdBy || defaultUserId,
      lastEditedBy: row.lastEditedBy || defaultUserId,
      createdAt: now,
      updatedAt: now
    };
    this.databaseRows.set(id, newRow);
    return newRow;
  }

  async getDatabaseRows(databaseId: string): Promise<DatabaseRow[]> {
    return Array.from(this.databaseRows.values()).filter(
      row => row.databaseId === databaseId
    );
  }

  async updateDatabaseRow(id: string, updates: Partial<DatabaseRow>): Promise<DatabaseRow | undefined> {
    const row = this.databaseRows.get(id);
    if (!row) return undefined;
    
    // If databaseId is being changed, validate the target database exists
    if (updates.databaseId && updates.databaseId !== row.databaseId) {
      if (!this.databases.has(updates.databaseId)) {
        throw new Error(`Target database with id ${updates.databaseId} does not exist`);
      }
      
      // Clean up orphaned row values when changing database
      // Remove all values for this row since they would be mismatched
      const valuesToDelete = Array.from(this.databaseRowValues.keys()).filter(valueId => {
        const value = this.databaseRowValues.get(valueId);
        return value?.rowId === id;
      });
      valuesToDelete.forEach(valueId => this.databaseRowValues.delete(valueId));
    }
    
    // Default user for now - in production this would come from authentication context
    const defaultUserId = 'default-user-id';
    const updatedRow = {
      ...row,
      ...updates,
      lastEditedBy: updates.lastEditedBy || defaultUserId,
      updatedAt: new Date()
    };
    this.databaseRows.set(id, updatedRow);
    return updatedRow;
  }

  async deleteDatabaseRow(id: string): Promise<boolean> {
    const deleted = this.databaseRows.delete(id);
    if (deleted) {
      // Cascade delete: remove all values for this row
      const valuesToDelete = Array.from(this.databaseRowValues.keys()).filter(valueId => {
        const value = this.databaseRowValues.get(valueId);
        return value?.rowId === id;
      });
      valuesToDelete.forEach(valueId => this.databaseRowValues.delete(valueId));
    }
    return deleted;
  }

  // Database Row Values operations
  async setRowValue(rowId: string, propertyId: string, value: any): Promise<DatabaseRowValue> {
    // Validate that the row and property exist
    const row = this.databaseRows.get(rowId);
    const property = this.databaseProperties.get(propertyId);
    
    if (!row) {
      throw new Error(`Row with id ${rowId} does not exist`);
    }
    if (!property) {
      throw new Error(`Property with id ${propertyId} does not exist`);
    }
    
    // Critical validation: ensure row and property belong to the same database
    if (row.databaseId !== property.databaseId) {
      throw new Error(`Row ${rowId} and property ${propertyId} belong to different databases`);
    }
    
    const id = randomUUID();
    const now = new Date();
    const rowValue: DatabaseRowValue = {
      id,
      rowId,
      propertyId,
      value,
      createdAt: now,
      updatedAt: now
    };
    
    // Remove existing value for this row/property combination
    const existingKey = Array.from(this.databaseRowValues.keys()).find(key => {
      const existing = this.databaseRowValues.get(key);
      return existing?.rowId === rowId && existing?.propertyId === propertyId;
    });
    if (existingKey) {
      this.databaseRowValues.delete(existingKey);
    }
    
    this.databaseRowValues.set(id, rowValue);
    return rowValue;
  }

  async getRowValues(rowId: string): Promise<DatabaseRowValue[]> {
    return Array.from(this.databaseRowValues.values()).filter(
      value => value.rowId === rowId
    );
  }

  async deleteRowValue(rowId: string, propertyId: string): Promise<boolean> {
    const key = Array.from(this.databaseRowValues.keys()).find(key => {
      const value = this.databaseRowValues.get(key);
      return value?.rowId === rowId && value?.propertyId === propertyId;
    });
    return key ? this.databaseRowValues.delete(key) : false;
  }

  // Database Views operations
  async createDatabaseView(view: Omit<DatabaseView, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseView> {
    // Validate that the database exists
    if (!this.databases.has(view.databaseId)) {
      throw new Error(`Database with id ${view.databaseId} does not exist`);
    }
    
    const id = randomUUID();
    const now = new Date();
    const newView: DatabaseView = {
      ...view,
      id,
      createdAt: now,
      updatedAt: now
    };
    this.databaseViews.set(id, newView);
    return newView;
  }

  async getDatabaseViews(databaseId: string): Promise<DatabaseView[]> {
    return Array.from(this.databaseViews.values()).filter(
      view => view.databaseId === databaseId
    );
  }

  async updateDatabaseView(id: string, updates: Partial<DatabaseView>): Promise<DatabaseView | undefined> {
    const view = this.databaseViews.get(id);
    if (!view) return undefined;
    
    // If databaseId is being changed, validate the target database exists
    if (updates.databaseId && updates.databaseId !== view.databaseId) {
      if (!this.databases.has(updates.databaseId)) {
        throw new Error(`Target database with id ${updates.databaseId} does not exist`);
      }
    }
    
    const updatedView = {
      ...view,
      ...updates,
      updatedAt: new Date()
    };
    this.databaseViews.set(id, updatedView);
    return updatedView;
  }

  async deleteDatabaseView(id: string): Promise<boolean> {
    return this.databaseViews.delete(id);
  }
  
  // Comments operations
  async createComment(comment: Omit<typeof comments.$inferInsert, 'id' | 'createdAt' | 'updatedAt'>): Promise<typeof comments.$inferSelect> {
    const id = randomUUID();
    const now = new Date();
    const newComment: typeof comments.$inferSelect = {
      ...comment,
      id,
      createdAt: now,
      updatedAt: now,
      resolvedBy: null,
      resolvedAt: null
    } as any;
    this.comments.set(id, newComment);
    return newComment;
  }
  
  async getComments(pageId: string): Promise<(typeof comments.$inferSelect)[]> {
    return Array.from(this.comments.values()).filter(
      comment => comment.pageId === pageId
    );
  }
  
  async updateComment(id: string, updates: Partial<typeof comments.$inferInsert>): Promise<typeof comments.$inferSelect | undefined> {
    const comment = this.comments.get(id);
    if (!comment) return undefined;
    
    const updatedComment = {
      ...comment,
      ...updates,
      updatedAt: new Date()
    };
    this.comments.set(id, updatedComment);
    return updatedComment;
  }
  
  async deleteComment(id: string): Promise<boolean> {
    return this.comments.delete(id);
  }
  
  async resolveComment(id: string, resolvedBy: string): Promise<typeof comments.$inferSelect | undefined> {
    const comment = this.comments.get(id);
    if (!comment) return undefined;
    
    const resolvedComment = {
      ...comment,
      resolvedBy,
      resolvedAt: new Date(),
      updatedAt: new Date()
    };
    this.comments.set(id, resolvedComment);
    return resolvedComment;
  }
  
  // Permissions operations
  async createPermission(permission: Omit<typeof permissions.$inferInsert, 'id' | 'createdAt'>): Promise<typeof permissions.$inferSelect> {
    const id = randomUUID();
    const now = new Date();
    const newPermission: typeof permissions.$inferSelect = {
      ...permission,
      id,
      createdAt: now
    } as any;
    this.permissions.set(id, newPermission);
    return newPermission;
  }
  
  async getPermissions(pageId: string): Promise<(typeof permissions.$inferSelect)[]> {
    return Array.from(this.permissions.values()).filter(
      permission => permission.pageId === pageId
    );
  }
  
  async updatePermission(id: string, updates: Partial<typeof permissions.$inferInsert>): Promise<typeof permissions.$inferSelect | undefined> {
    const permission = this.permissions.get(id);
    if (!permission) return undefined;
    
    const updatedPermission = {
      ...permission,
      ...updates
    };
    this.permissions.set(id, updatedPermission);
    return updatedPermission;
  }
  
  async deletePermission(id: string): Promise<boolean> {
    return this.permissions.delete(id);
  }
  
  async createPublicLink(pageId: string, data: { role: string; type: string; createdBy: string }): Promise<typeof permissions.$inferSelect> {
    const publicId = randomUUID();
    return this.createPermission({
      pageId,
      userId: null,
      role: data.role,
      type: 'public_link',
      publicId,
      createdBy: data.createdBy
    });
  }
  
  async getPageByPublicId(publicId: string): Promise<any> {
    const permission = Array.from(this.permissions.values()).find(
      p => p.publicId === publicId && p.type === 'public_link'
    );
    if (!permission) return null;
    
    // Here you would return the actual page data based on permission.pageId
    // For now returning a simple object
    return { pageId: permission.pageId, role: permission.role };
  }
}

// Persistent Memory Storage with JSON file backup
export class PersistentMemStorage extends MemStorage {
  private dataFile: string;
  private autosaveEnabled: boolean = true;

  constructor(dataFile: string = './data/storage.json') {
    super();
    this.dataFile = path.resolve(dataFile);
    this.loadData();
  }

  private async loadData(): Promise<void> {
    try {
      // Create data directory if it doesn't exist
      const dataDir = path.dirname(this.dataFile);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      if (fs.existsSync(this.dataFile)) {
        const data = JSON.parse(fs.readFileSync(this.dataFile, 'utf-8'));
        
        // Restore data to Maps with proper Date hydration
        if (data.users) {
          for (const [id, userData] of Object.entries(data.users)) {
            const user = userData as any;
            // Hydrate Date fields
            if (user.createdAt) user.createdAt = new Date(user.createdAt);
            if (user.updatedAt) user.updatedAt = new Date(user.updatedAt);
            this.users.set(id, user as User);
          }
        }
        
        if (data.pages) {
          for (const [id, pageData] of Object.entries(data.pages)) {
            const page = pageData as any;
            // Hydrate Date fields
            if (page.createdAt) page.createdAt = new Date(page.createdAt);
            if (page.updatedAt) page.updatedAt = new Date(page.updatedAt);
            this.pages.set(id, page as Page);
          }
        }
        
        if (data.databases) {
          for (const [id, databaseData] of Object.entries(data.databases)) {
            const database = databaseData as any;
            // Hydrate Date fields
            if (database.createdAt) database.createdAt = new Date(database.createdAt);
            if (database.updatedAt) database.updatedAt = new Date(database.updatedAt);
            this.databases.set(id, database as Database);
          }
        }
        
        if (data.databaseProperties) {
          for (const [id, propData] of Object.entries(data.databaseProperties)) {
            const prop = propData as any;
            // Hydrate Date fields
            if (prop.createdAt) prop.createdAt = new Date(prop.createdAt);
            if (prop.updatedAt) prop.updatedAt = new Date(prop.updatedAt);
            this.databaseProperties.set(id, prop as DatabaseProperty);
          }
        }
        
        if (data.databaseRows) {
          for (const [id, rowData] of Object.entries(data.databaseRows)) {
            const row = rowData as any;
            // Hydrate Date fields
            if (row.createdAt) row.createdAt = new Date(row.createdAt);
            if (row.updatedAt) row.updatedAt = new Date(row.updatedAt);
            this.databaseRows.set(id, row as DatabaseRow);
          }
        }
        
        if (data.databaseRowValues) {
          for (const [id, valueData] of Object.entries(data.databaseRowValues)) {
            const value = valueData as any;
            // Hydrate Date fields
            if (value.createdAt) value.createdAt = new Date(value.createdAt);
            if (value.updatedAt) value.updatedAt = new Date(value.updatedAt);
            this.databaseRowValues.set(id, value as DatabaseRowValue);
          }
        }
        
        if (data.databaseViews) {
          for (const [id, viewData] of Object.entries(data.databaseViews)) {
            const view = viewData as any;
            // Hydrate Date fields
            if (view.createdAt) view.createdAt = new Date(view.createdAt);
            if (view.updatedAt) view.updatedAt = new Date(view.updatedAt);
            this.databaseViews.set(id, view as DatabaseView);
          }
        }
        
        console.log(`📁 Dados carregados de ${this.dataFile} (com hidratação de datas)`);
      } else {
        console.log(`📁 Arquivo de dados não existe, iniciando com dados limpos: ${this.dataFile}`);
      }
    } catch (error) {
      console.error(`❌ Erro ao carregar dados de ${this.dataFile}:`, error);
    }
  }

  private async saveData(): Promise<void> {
    if (!this.autosaveEnabled) return;

    try {
      const data = {
        users: Object.fromEntries(this.users),
        pages: Object.fromEntries(this.pages),
        databases: Object.fromEntries(this.databases),
        databaseProperties: Object.fromEntries(this.databaseProperties),
        databaseRows: Object.fromEntries(this.databaseRows),
        databaseRowValues: Object.fromEntries(this.databaseRowValues),
        databaseViews: Object.fromEntries(this.databaseViews),
        lastSaved: new Date().toISOString()
      };

      const dataDir = path.dirname(this.dataFile);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      // Use async write to avoid blocking the event loop
      await fs.promises.writeFile(this.dataFile, JSON.stringify(data, null, 2), 'utf-8');
      console.log(`💾 Dados salvos em ${this.dataFile} (async)`);
    } catch (error) {
      console.error(`❌ Erro ao salvar dados em ${this.dataFile}:`, error);
    }
  }

  // Override all create/update/delete methods to trigger autosave
  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await super.createUser(insertUser);
    await this.saveData();
    return result;
  }

  async createPage(page: Omit<Page, 'id' | 'createdAt' | 'updatedAt'>): Promise<Page> {
    const result = await super.createPage(page);
    await this.saveData();
    return result;
  }

  async updatePage(id: string, updates: Partial<Page>): Promise<Page | undefined> {
    const result = await super.updatePage(id, updates);
    if (result) await this.saveData();
    return result;
  }

  async deletePage(id: string): Promise<boolean> {
    const result = await super.deletePage(id);
    if (result) await this.saveData();
    return result;
  }

  async createDatabase(database: InsertDatabase): Promise<Database> {
    const result = await super.createDatabase(database);
    await this.saveData();
    return result;
  }

  async updateDatabase(id: string, updates: Partial<Database>): Promise<Database | undefined> {
    const result = await super.updateDatabase(id, updates);
    if (result) await this.saveData();
    return result;
  }

  async deleteDatabase(id: string): Promise<boolean> {
    const result = await super.deleteDatabase(id);
    if (result) await this.saveData();
    return result;
  }

  async createDatabaseProperty(property: Omit<DatabaseProperty, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseProperty> {
    const result = await super.createDatabaseProperty(property);
    await this.saveData();
    return result;
  }

  async updateDatabaseProperty(id: string, updates: Partial<DatabaseProperty>): Promise<DatabaseProperty | undefined> {
    const result = await super.updateDatabaseProperty(id, updates);
    if (result) await this.saveData();
    return result;
  }

  async deleteDatabaseProperty(id: string): Promise<boolean> {
    const result = await super.deleteDatabaseProperty(id);
    if (result) await this.saveData();
    return result;
  }

  async createDatabaseRow(row: Omit<DatabaseRow, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseRow> {
    const result = await super.createDatabaseRow(row);
    await this.saveData();
    return result;
  }

  async updateDatabaseRow(id: string, updates: Partial<DatabaseRow>): Promise<DatabaseRow | undefined> {
    const result = await super.updateDatabaseRow(id, updates);
    if (result) await this.saveData();
    return result;
  }

  async deleteDatabaseRow(id: string): Promise<boolean> {
    const result = await super.deleteDatabaseRow(id);
    if (result) await this.saveData();
    return result;
  }

  async setRowValue(rowId: string, propertyId: string, value: any): Promise<DatabaseRowValue> {
    const result = await super.setRowValue(rowId, propertyId, value);
    await this.saveData();
    return result;
  }

  async deleteRowValue(rowId: string, propertyId: string): Promise<boolean> {
    const result = await super.deleteRowValue(rowId, propertyId);
    if (result) await this.saveData();
    return result;
  }

  async createDatabaseView(view: Omit<DatabaseView, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseView> {
    const result = await super.createDatabaseView(view);
    await this.saveData();
    return result;
  }

  async updateDatabaseView(id: string, updates: Partial<DatabaseView>): Promise<DatabaseView | undefined> {
    const result = await super.updateDatabaseView(id, updates);
    if (result) await this.saveData();
    return result;
  }

  async deleteDatabaseView(id: string): Promise<boolean> {
    const result = await super.deleteDatabaseView(id);
    if (result) await this.saveData();
    return result;
  }

  // Utility methods
  async backup(backupPath?: string): Promise<void> {
    const backup = backupPath || `${this.dataFile}.backup.${Date.now()}.json`;
    await this.saveDataTo(backup);
    console.log(`🔄 Backup criado em ${backup}`);
  }

  private async saveDataTo(filePath: string): Promise<void> {
    const data = {
      users: Object.fromEntries(this.users),
      databases: Object.fromEntries(this.databases),
      databaseProperties: Object.fromEntries(this.databaseProperties),
      databaseRows: Object.fromEntries(this.databaseRows),
      databaseRowValues: Object.fromEntries(this.databaseRowValues),
      databaseViews: Object.fromEntries(this.databaseViews),
      backupCreated: new Date().toISOString()
    };

    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Use async write to avoid blocking the event loop
    await fs.promises.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
  }

  disableAutosave(): void {
    this.autosaveEnabled = false;
  }

  enableAutosave(): void {
    this.autosaveEnabled = true;
  }
}

export const storage = new PersistentMemStorage();

using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Application.Common.Security;
using BancoContactar.GestionUsuarios.Domain.Entities;
using BancoContactar.GestionUsuarios.Domain.Enums;
using Moq;
using NUnit.Framework;
using Shouldly;

namespace BancoContactar.GestionUsuarios.Application.UnitTests;

[TestFixture]
public class GamPermissionResolverTests
{
    private Mock<IApplicationDbContext> _mockContext;
    private List<GamUser> _users;
    private List<GamRole> _roles;
    private List<GamUserRole> _userRoles;
    private List<GamRolePermission> _rolePermissions;
    private List<GamUserPermission> _userPermissions;
    private List<GamPermissionDefinition> _permissions;

    [SetUp]
    public void Setup()
    {
        _mockContext = new Mock<IApplicationDbContext>();

        // Set up in-memory lists representing database
        _users = new List<GamUser>();
        _roles = new List<GamRole>();
        _userRoles = new List<GamUserRole>();
        _rolePermissions = new List<GamRolePermission>();
        _userPermissions = new List<GamUserPermission>();
        _permissions = new List<GamPermissionDefinition>();

        // Mock DbSets using Moq and Queryable extensions
        _mockContext.Setup(c => c.GamUsers).Returns(MockDbSet(_users).Object);
        _mockContext.Setup(c => c.GamRoles).Returns(MockDbSet(_roles).Object);
        _mockContext.Setup(c => c.GamUserRoles).Returns(MockDbSet(_userRoles).Object);
        _mockContext.Setup(c => c.GamRolePermissions).Returns(MockDbSet(_rolePermissions).Object);
        _mockContext.Setup(c => c.GamUserPermissions).Returns(MockDbSet(_userPermissions).Object);
        _mockContext.Setup(c => c.GamPermissionDefinitions).Returns(MockDbSet(_permissions).Object);
    }

    private static Mock<Microsoft.EntityFrameworkCore.DbSet<T>> MockDbSet<T>(List<T> sourceList) where T : class
    {
        var queryable = sourceList.AsQueryable();
        var mockDbSet = new Mock<Microsoft.EntityFrameworkCore.DbSet<T>>();
        
        mockDbSet.As<IQueryable<T>>().Setup(m => m.Provider).Returns(queryable.Provider);
        mockDbSet.As<IQueryable<T>>().Setup(m => m.Expression).Returns(queryable.Expression);
        mockDbSet.As<IQueryable<T>>().Setup(m => m.ElementType).Returns(queryable.ElementType);
        mockDbSet.As<IQueryable<T>>().Setup(m => m.GetEnumerator()).Returns(queryable.GetEnumerator());
        
        return mockDbSet;
    }

    [Test]
    public async Task GetResolvedPermissionsAsync_ShouldReturnEmpty_WhenUserDoesNotExistOrIsInactive()
    {
        // Arrange
        var resolver = new GamPermissionResolver(_mockContext.Object);

        // Act
        var result = await resolver.GetResolvedPermissionsAsync(999, CancellationToken.None);

        // Assert
        result.ShouldBeEmpty();
    }

    [Test]
    public async Task GetResolvedPermissionsAsync_ShouldResolvePermissionsFromHierarchicalRoles()
    {
        // Arrange
        var userId = 1;
        var user = new GamUser { Username = "juan" };
        // Set ID using reflection since setter is protected
        typeof(GamUser).GetProperty("Id")?.SetValue(user, userId);
        _users.Add(user);

        // Define Permissions
        var permCreate = new GamPermissionDefinition { Name = "customer_create" };
        typeof(GamPermissionDefinition).GetProperty("Id")?.SetValue(permCreate, 10);
        var permDelete = new GamPermissionDefinition { Name = "customer_delete" };
        typeof(GamPermissionDefinition).GetProperty("Id")?.SetValue(permDelete, 20);
        
        _permissions.AddRange([permCreate, permDelete]);

        // Define Roles: Supervisor (Id 2) inherits from Vendedor (Id 1)
        var vendedorRole = new GamRole { Name = "Vendedor" };
        typeof(GamRole).GetProperty("Id")?.SetValue(vendedorRole, 1);
        
        var supervisorRole = new GamRole { Name = "Supervisor", ParentRoleId = 1, ParentRole = vendedorRole };
        typeof(GamRole).GetProperty("Id")?.SetValue(supervisorRole, 2);

        _roles.AddRange([vendedorRole, supervisorRole]);

        // Role permissions
        _rolePermissions.Add(new GamRolePermission { RoleId = 1, PermissionDefinitionId = 10, PermissionDefinition = permCreate, AccessType = GamAccessType.Allow });
        _rolePermissions.Add(new GamRolePermission { RoleId = 2, PermissionDefinitionId = 20, PermissionDefinition = permDelete, AccessType = GamAccessType.Allow });

        // Assign Supervisor role to Juan
        _userRoles.Add(new GamUserRole { UserId = userId, RoleId = 2, Role = supervisorRole });

        var resolver = new GamPermissionResolver(_mockContext.Object);

        // Act
        var result = (await resolver.GetResolvedPermissionsAsync(userId, CancellationToken.None)).ToList();

        // Assert
        result.ShouldContain("customer_create"); // Inherited from Vendedor
        result.ShouldContain("customer_delete"); // Assigned to Supervisor
        result.Count.ShouldBe(2);
    }

    [Test]
    public async Task GetResolvedPermissionsAsync_ShouldApplyDenyOverridesRules()
    {
        // Arrange
        var userId = 1;
        var user = new GamUser { Username = "juan" };
        typeof(GamUser).GetProperty("Id")?.SetValue(user, userId);
        _users.Add(user);

        var permCreate = new GamPermissionDefinition { Name = "customer_create" };
        typeof(GamPermissionDefinition).GetProperty("Id")?.SetValue(permCreate, 10);
        var permDelete = new GamPermissionDefinition { Name = "customer_delete" };
        typeof(GamPermissionDefinition).GetProperty("Id")?.SetValue(permDelete, 20);
        
        _permissions.AddRange([permCreate, permDelete]);

        var adminRole = new GamRole { Name = "Admin" };
        typeof(GamRole).GetProperty("Id")?.SetValue(adminRole, 1);
        _roles.Add(adminRole);

        // Role grants both ALLOW
        _rolePermissions.Add(new GamRolePermission { RoleId = 1, PermissionDefinitionId = 10, PermissionDefinition = permCreate, AccessType = GamAccessType.Allow });
        _rolePermissions.Add(new GamRolePermission { RoleId = 1, PermissionDefinitionId = 20, PermissionDefinition = permDelete, AccessType = GamAccessType.Allow });

        _userRoles.Add(new GamUserRole { UserId = userId, RoleId = 1, Role = adminRole });

        // User direct override: DENY for customer_delete
        _userPermissions.Add(new GamUserPermission { UserId = userId, PermissionDefinitionId = 20, PermissionDefinition = permDelete, AccessType = GamAccessType.Deny });

        var resolver = new GamPermissionResolver(_mockContext.Object);

        // Act
        var result = (await resolver.GetResolvedPermissionsAsync(userId, CancellationToken.None)).ToList();

        // Assert
        result.ShouldContain("customer_create"); // Allowed via Role
        result.ShouldNotContain("customer_delete"); // Revoked via Direct DENY
        result.Count.ShouldBe(1);
    }
}
